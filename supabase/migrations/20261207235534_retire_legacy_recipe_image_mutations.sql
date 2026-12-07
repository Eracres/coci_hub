-- CociHub - Audit 14.4.5C
-- Retire legacy main image mutation routes.
-- Preserve existing image delivery and other buckets.

do $migration$
begin

    if current_user <> 'postgres' then
        raise exception 'Owner migration required';
    end if;

    if has_table_privilege(
        'authenticated',
        'public.recipes',
        'UPDATE'
    ) then
        raise exception 'Unexpected table-level update privilege';
    end if;

    if to_regprocedure(
        'public.update_my_recipe_image_if_version(uuid,text,text,text)'
    ) is null then
        raise exception 'Conditional image RPC unavailable';
    end if;

    if to_regprocedure(
        'public.update_my_recipe_image(uuid,text,text)'
    ) is null then
        raise exception 'Legacy internal helper unavailable';
    end if;

    if (
        select count(*)
        from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and permissive = 'RESTRICTIVE'
          and policyname in (
              'recipe_images_legacy_insert_transition',
              'recipe_images_legacy_update_transition',
              'recipe_images_block_attached_delete'
          )
    ) <> 3 then
        raise exception 'Unexpected Storage policy baseline';
    end if;

end;
$migration$;


-- ========================================================
-- 1. BLOCK DIRECT IMAGE METADATA UPDATES
-- ========================================================

revoke update (
    image_path,
    image_alt
)
on public.recipes
from public, anon, authenticated;


-- ========================================================
-- 2. RETIRE EXTERNAL LEGACY RPC ACCESS
--
-- Preserve the owner-only helper because the conditional
-- RPC still uses it for legacy ALT editing and detachment.
-- ========================================================

revoke all on function
    public.update_my_recipe_image(uuid,text,text)
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;


-- ========================================================
-- 3. REJECT NEW LEGACY IMAGE REFERENCES
--
-- Preserve existing image references.
-- Preserve explicit NULL image fields in AI draft creation.
-- ========================================================

create function
cocihub_private.guard_retired_recipe_image_attachment()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin

    if tg_op = 'INSERT' then

        if new.image_path is not null
           or new.image_alt is not null
        then

            raise exception
                'New recipes require reserved image workflow'
                using errcode = '42501';

        end if;

        return new;

    end if;

    if new.image_path is not null

       and new.image_path
           is distinct from old.image_path

       and split_part(
           new.image_path, '/', 3
       ) not like 'main-%'

    then

        raise exception
            'Legacy recipe image attachment disabled'
            using errcode = '42501';

    end if;

    return new;

end;
$function$;

alter function
    cocihub_private.guard_retired_recipe_image_attachment()
owner to postgres;

revoke all on function
    cocihub_private.guard_retired_recipe_image_attachment()
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

create trigger a02_recipes_guard_retired_image_attachment
before insert or update of image_path
on public.recipes
for each row
execute function
    cocihub_private.guard_retired_recipe_image_attachment();


-- ========================================================
-- 4. RESERVED UPLOADS ONLY
-- ========================================================

alter policy recipe_images_legacy_insert_transition
on storage.objects
with check (

    bucket_id <> 'recipe-images'

    or (

        storage.allow_any_operation(
            array['object.upload'::text]
        )

        and public.can_upload_reserved_recipe_image(name)

    )

);


-- ========================================================
-- 5. IMMUTABLE MAIN IMAGE OBJECTS
-- ========================================================

alter policy recipe_images_legacy_update_transition
on storage.objects
using (
    bucket_id <> 'recipe-images'
)
with check (
    bucket_id <> 'recipe-images'
);


-- ========================================================
-- 6. NO DIRECT USER OR ADMINISTRATOR DELETION
--
-- Dedicated worker policies are intentionally unchanged.
-- ========================================================

alter policy recipe_images_block_attached_delete
on storage.objects
to anon, authenticated
using (
    bucket_id <> 'recipe-images'
);

notify pgrst, 'reload schema';

-- No Storage mutations.
-- No worker activation.
-- No historical image deletion.
