-- Audit 14: Optimistic concurrency for main recipe images.
-- Transitional foundation: legacy paths remain supported.

-- ========================================================
-- VERIFY EXPECTED FUNCTION BASELINE
-- ========================================================

do $$
begin

    if md5(pg_get_functiondef(
        'public.update_my_recipe_image(uuid,text,text)'::regprocedure
    )) <> 'bcdb0d094558cb2d28fae613a3272d6b'
    then
        raise exception 'Unexpected legacy image RPC definition';
    end if;

    if md5(pg_get_functiondef(
        'public.lock_recipe_for_edit(uuid)'::regprocedure
    )) <> 'f5aea9a15bfa6e6fb4373f122fa4abb6'
    then
        raise exception 'Unexpected recipe locking definition';
    end if;

    if md5(pg_get_functiondef(
        'public.can_delete_detached_recipe_image(text)'::regprocedure
    )) <> '29ae4587b588e737765c3f8b89487bc2'
    then
        raise exception 'Unexpected image deletion guard';
    end if;

end;
$$;

-- ========================================================
-- IMAGE-SPECIFIC REVISION
-- ========================================================

alter table public.recipes
add column image_revision bigint not null default 0;

alter table public.recipes
add constraint recipes_image_revision_nonnegative
check (image_revision >= 0);

-- ========================================================
-- SERVER-CONTROLLED REVISION TRACKING
-- ========================================================

create function cocihub_private.track_recipe_image_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin

    if tg_op = 'INSERT' then

        new.image_revision := 0;

    elsif new.image_path is distinct from old.image_path
       or new.image_alt is distinct from old.image_alt
    then

        new.image_revision := old.image_revision + 1;

    else

        new.image_revision := old.image_revision;

    end if;

    return new;

end;
$$;

create trigger recipes_track_image_revision
before insert or update
on public.recipes
for each row
execute function cocihub_private.track_recipe_image_revision();

-- ========================================================
-- AUTHORIZED IMAGE SNAPSHOT
-- ========================================================

create function public.get_my_recipe_image_snapshot(
    p_recipe_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_user_id uuid := auth.uid();
    v_snapshot jsonb;
begin

    if v_user_id is null or p_recipe_id is null then
        raise exception 'Not authorized'
            using errcode = '42501';
    end if;

    select jsonb_build_object(
        'recipeId', r.id,
        'imagePath', r.image_path,
        'imageAlt', r.image_alt,
        'revision', r.image_revision::text
    )
    into v_snapshot
    from public.recipes r
    where r.id = p_recipe_id
      and (
          coalesce(public.is_admin(), false)
          or (
              r.author_id = v_user_id
              and r.status = 'draft'::public.recipe_status
          )
      );

    if not found then
        raise exception 'Not authorized'
            using errcode = '42501';
    end if;

    return v_snapshot;

end;
$$;

-- ========================================================
-- CONDITIONAL IMAGE EDITING
-- ========================================================

create function public.update_my_recipe_image_if_version(
    p_recipe_id uuid,
    p_expected_revision text,
    p_image_path text,
    p_image_alt text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_revision bigint;
    v_current_path text;
begin

    -- The existing helper locks the recipe and rechecks
    -- ownership and editing permissions.

    if public.lock_recipe_for_edit(p_recipe_id)
        is not true
    then
        raise exception 'Not authorized'
            using errcode = '42501';
    end if;

    if p_expected_revision is null
       or p_expected_revision !~ '^(0|[1-9][0-9]{0,18})$'
    then
        raise exception 'Invalid image revision'
            using errcode = '22023';
    end if;

    select r.image_revision, r.image_path
    into v_revision, v_current_path
    from public.recipes r
    where r.id = p_recipe_id;

    if not found then
        raise exception 'Recipe not found'
            using errcode = 'P0002';
    end if;

    -- Reject stale requests while holding the recipe lock.

    if v_revision::text is distinct from p_expected_revision
    then
        raise exception 'Recipe image revision conflict'
            using errcode = 'PT409';
    end if;

    -- Transitional API:
    -- allow ALT changes and intentional detachment.
    -- New attachments will use a separate reserved workflow.

    if p_image_path is not null
       and p_image_path is distinct from v_current_path
    then
        raise exception 'New image attachments require reserved workflow'
            using errcode = '22023';
    end if;

    perform public.update_my_recipe_image(
        p_recipe_id,
        p_image_path,
        p_image_alt
    );

    -- Read the actual state after the existing validation
    -- and revision trigger have completed.

    return (
        select jsonb_build_object(
            'recipeId', r.id,
            'imagePath', r.image_path,
            'imageAlt', r.image_alt,
            'revision', r.image_revision::text
        )
        from public.recipes r
        where r.id = p_recipe_id
    );

end;
$$;

-- ========================================================
-- FUNCTION OWNERSHIP AND EXECUTION PERMISSIONS
-- ========================================================

alter function cocihub_private.track_recipe_image_revision()
owner to postgres;

alter function public.get_my_recipe_image_snapshot(uuid)
owner to postgres;

alter function public.update_my_recipe_image_if_version(
    uuid,text,text,text
)
owner to postgres;

revoke all on function
    cocihub_private.track_recipe_image_revision(),
    public.get_my_recipe_image_snapshot(uuid),
    public.update_my_recipe_image_if_version(uuid,text,text,text)
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker;

grant execute on function
    public.get_my_recipe_image_snapshot(uuid),
    public.update_my_recipe_image_if_version(uuid,text,text,text)
to authenticated;

notify pgrst, 'reload schema';
