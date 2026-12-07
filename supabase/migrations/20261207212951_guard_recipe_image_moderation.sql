-- Audit 14.4.5A
-- Protect main recipe image mutations during moderation.
-- Preserve the existing generic recipe edit authorization.

-- ========================================================
-- 01. IMAGE-SPECIFIC AUTHORIZATION AND ROW LOCK
-- ========================================================

create function
cocihub_private.lock_recipe_for_image_edit(
    p_recipe_id uuid
)
returns boolean
language plpgsql
volatile
security invoker
set search_path = ''
as $function$
begin

    if public.lock_recipe_for_edit(p_recipe_id)
        is not true
    then
        return false;
    end if;

    -- The recipe row is already locked.
    -- Check its current moderation state after acquisition.

    return exists (
        select 1
        from public.recipes
        where id = p_recipe_id
          and status <>
              'pending_review'::public.recipe_status
    );

end;
$function$;

alter function
cocihub_private.lock_recipe_for_image_edit(uuid)
owner to postgres;

revoke all on function
    cocihub_private.lock_recipe_for_image_edit(uuid)
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

-- ========================================================
-- 02. PROTECT IMAGE MUTATION RPCS
-- ========================================================

do $migration$
declare
    v_signature text;
    v_oid oid;
    v_source text;

    v_old constant text :=
        'public.lock_recipe_for_edit(p_recipe_id)';

    v_new constant text :=
        'cocihub_private.lock_recipe_for_image_edit(p_recipe_id)';

begin

    foreach v_signature in array array[
        'cocihub_private.reserve_recipe_image_upload(uuid,text,text)',
        'public.finalize_recipe_image_upload(uuid,uuid,text)',
        'public.update_my_recipe_image_if_version(uuid,text,text,text)',
        'public.update_my_recipe_image(uuid,text,text)'
    ]
    loop

        v_oid := to_regprocedure(v_signature);

        if v_oid is null then
            raise exception 'Missing image function: %',
                v_signature;
        end if;

        if not exists (
            select 1
            from pg_proc
            where oid = v_oid
              and prosecdef
              and provolatile = 'v'
              and pg_get_userbyid(proowner) = 'postgres'
        ) then
            raise exception 'Unexpected image function configuration: %',
                v_signature;
        end if;

        v_source := pg_get_functiondef(v_oid);

        if length(v_source) -
           length(replace(v_source, v_old, ''))
           <> length(v_old)
        then
            raise exception 'Unexpected authorization anchor: %',
                v_signature;
        end if;

        execute replace(
            v_source,
            v_old,
            v_new
        );

        raise notice 'Image moderation lock applied: %',
            v_signature;

    end loop;

end;
$migration$;

-- ========================================================
-- 03. RECHECK MODERATION BEFORE RESERVED STORAGE UPLOAD
-- ========================================================

do $migration$
declare

    v_source text;

    v_old constant text :=
        'and q.expected_revision = r.image_revision';

    v_new constant text :=
        'and q.expected_revision = r.image_revision
         and r.status <>
             ''pending_review''::public.recipe_status';

begin

    v_source := pg_get_functiondef(
        'public.can_upload_reserved_recipe_image(text)'::regprocedure
    );

    if length(v_source) -
       length(replace(v_source, v_old, ''))
       <> length(v_old)
    then
        raise exception 'Unexpected reserved upload authorization anchor';
    end if;

    execute replace(
        v_source,
        v_old,
        v_new
    );

end;
$migration$;

-- ========================================================
-- 04. DEFENSE IN DEPTH FOR DIRECT DATABASE WRITES
-- ========================================================

create function
cocihub_private.guard_recipe_image_moderation()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin

    if (
        old.status =
            'pending_review'::public.recipe_status

        or new.status =
            'pending_review'::public.recipe_status
    )
    and (
        new.image_path is distinct from old.image_path
        or new.image_alt is distinct from old.image_alt
    )
    then

        raise exception
            'Recipe image cannot change during review'
            using errcode = '42501';

    end if;

    return new;

end;
$function$;

alter function
cocihub_private.guard_recipe_image_moderation()
owner to postgres;

revoke all on function
    cocihub_private.guard_recipe_image_moderation()
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

create trigger a01_recipes_guard_image_moderation
before update
on public.recipes
for each row
execute function
    cocihub_private.guard_recipe_image_moderation();

notify pgrst, 'reload schema';
