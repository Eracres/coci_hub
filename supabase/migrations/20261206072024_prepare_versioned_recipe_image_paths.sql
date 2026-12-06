-- Audit 14: Prepare protected delivery of versioned main images.
-- Transitional migration.
-- Versioned uploads and attachments remain disabled.

-- ========================================================
-- VERIFY EXISTING STORAGE BASELINE
-- ========================================================

do $$
begin

    if not exists (
        select 1
        from storage.buckets
        where id = 'recipe-images'
          and public is false
    ) then
        raise exception 'Expected private recipe image bucket';
    end if;

    if exists (
        select 1
        from storage.objects
        where bucket_id = 'recipe-images'
          and name !~
              '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main[.](jpg|jpeg|png|webp)$'
    ) then
        raise exception 'Unexpected existing recipe image path';
    end if;

    if md5(pg_get_functiondef(
        'public.can_read_recipe_image_object(text)'::regprocedure
    )) <> 'a199d70d440567ed6727a37ffaba5934'
    then
        raise exception 'Unexpected image authorization definition';
    end if;

    if to_regprocedure(
        'public.reserve_recipe_image_upload(uuid,text,text)'
    ) is not null then
        raise exception 'Unexpected public reservation API';
    end if;

    if not exists (
        select 1
        from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname =
              'recipe_images_block_attached_delete'
          and permissive = 'RESTRICTIVE'
          and cmd = 'DELETE'
    ) then
        raise exception 'Existing deletion protection missing';
    end if;

end;
$$;

-- ========================================================
-- EXTEND PATH VALIDATION WITHOUT CHANGING AUTHORIZATION
-- ========================================================

do $migration$
declare

    v_old_pattern constant text :=
        $pattern$^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main\.(jpg|jpeg|png|webp)$$pattern$;

    v_new_pattern constant text :=
        '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main(-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?[.](jpg|jpeg|png|webp)$';

    v_source text;

    v_policy record;

    v_policy_count integer := 0;

begin

    -- Preserve the existing authorization logic and ACL.
    -- Only its canonical path expression is replaced.

    v_source := pg_get_functiondef(
        'public.can_read_recipe_image_object(text)'::regprocedure
    );

    if length(v_source) -
       length(replace(v_source, v_old_pattern, ''))
       <> length(v_old_pattern)
    then
        raise exception 'Unexpected read function replacement anchor';
    end if;

    execute replace(
        v_source,
        v_old_pattern,
        v_new_pattern
    );

    -- Preserve the existing reader operation restrictions,
    -- comment-image branch and policy permissions.

    for v_policy in

        select *
        from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname in (
              'recipe_images_backend_reader',
              'recipe_images_backend_reader_guard'
          )
        order by policyname

    loop

        if v_policy.roles is distinct from
            array['cocihub_image_reader']::name[]
        then
            raise exception 'Unexpected technical reader role';
        end if;

        if v_policy.policyname =
            'recipe_images_backend_reader'
        then

            if v_policy.cmd <> 'SELECT'
               or v_policy.permissive <> 'PERMISSIVE'
               or v_policy.with_check is not null
            then
                raise exception 'Unexpected reader policy';
            end if;

        else

            if v_policy.cmd <> 'ALL'
               or v_policy.permissive <> 'RESTRICTIVE'
               or v_policy.with_check is distinct from 'false'
            then
                raise exception 'Unexpected reader guard';
            end if;

        end if;

        if v_policy.qual is null
           or length(v_policy.qual) -
              length(replace(
                  v_policy.qual,
                  v_old_pattern,
                  ''
              ))
              <> length(v_old_pattern)
        then
            raise exception 'Unexpected reader policy anchor: %',
                v_policy.policyname;
        end if;

        execute format(
            'alter policy %I on storage.objects using (%s)',
            v_policy.policyname,
            replace(
                v_policy.qual,
                v_old_pattern,
                v_new_pattern
            )
        );

        v_policy_count := v_policy_count + 1;

    end loop;

    if v_policy_count <> 2 then
        raise exception 'Expected two technical reader policies';
    end if;

end;
$migration$;

-- ========================================================
-- TRANSITIONAL WRITE PROTECTION
-- ========================================================

-- Existing administrative policies are permissive.
-- Add restrictive policies so they cannot authorize
-- new-format uploads before the reservation workflow exists.

create policy recipe_images_legacy_insert_transition
on storage.objects
as restrictive
for insert
to anon, authenticated
with check (
    bucket_id <> 'recipe-images'
    or name ~
        '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main[.](jpg|jpeg|png|webp)$'
);

create policy recipe_images_legacy_update_transition
on storage.objects
as restrictive
for update
to anon, authenticated
using (
    bucket_id <> 'recipe-images'
    or name ~
        '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main[.](jpg|jpeg|png|webp)$'
)
with check (
    bucket_id <> 'recipe-images'
    or name ~
        '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main[.](jpg|jpeg|png|webp)$'
);

-- The existing metadata guard, publication constraint,
-- legacy image RPC and deletion guard remain unchanged.
-- No versioned attachment or upload is activated.

notify pgrst, 'reload schema';
