-- CociHub - Phase H.1
-- Block direct community image deletion.
-- No worker grants or processing activation.

-- =========================================================
-- 1. SECURITY PRECONDITIONS
-- =========================================================

do $migration$
declare
  v_policy record;
begin
  perform set_config('lock_timeout', '5s', true);

  if not exists (
    select 1
    from storage.buckets
    where id = 'recipe-comment-images'
      and public is false
  ) then
    raise exception 'Expected private comment image bucket';
  end if;

  if (
    select count(*)
    from pg_class
    where oid in (
      'storage.objects'::regclass,
      'storage.buckets'::regclass
    )
      and relrowsecurity
  ) <> 2 then
    raise exception 'Storage RLS must be enabled';
  end if;

  if to_regclass(
    'cocihub_cleanup_auth.worker_identity'
  ) is null then
    raise exception 'Cleanup identity registry unavailable';
  end if;

  if exists (
    select 1
    from cocihub_cleanup_auth.worker_identity
    where processing_enabled
  ) then
    raise exception 'Cleanup processing must remain disabled';
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conrelid =
      'cocihub_cleanup_auth.worker_identity'::regclass
      and conname = 'cleanup_processing_not_released'
      and convalidated
  ) then
    raise exception 'Database processing lock unavailable';
  end if;

  if has_table_privilege(
    'cocihub_cleanup_worker',
    'storage.objects',
    'DELETE'
  ) then
    raise exception 'Unexpected existing worker deletion privilege';
  end if;

  select *
  into v_policy
  from pg_policies
  where schemaname = 'storage'
    and tablename = 'objects'
    and policyname = 'comment_images_allowed_operations';

  if not found then
    raise exception 'Existing operation policy unavailable';
  end if;

  -- Verify that changing this policy cannot affect
  -- technical image reader authorization.

  if v_policy.permissive <> 'RESTRICTIVE'
    or v_policy.cmd <> 'ALL'
    or not (
      v_policy.roles <@
        array['anon','authenticated']::name[]
    )
    or not (
      'authenticated'::name = any(v_policy.roles)
    )
  then
    raise exception 'Unexpected operation policy scope';
  end if;

  if position(
    'recipe-comment-images' in coalesce(v_policy.qual, '')
  ) = 0

  or position(
    'object.upload' in coalesce(v_policy.qual, '')
  ) = 0

  or position(
    'object.delete_many' in coalesce(v_policy.qual, '')
  ) = 0

  or position(
    'object.upload' in coalesce(v_policy.with_check, '')
  ) = 0

  then
    raise exception 'Unexpected operation policy definition';
  end if;
end;
$migration$;

-- =========================================================
-- 2. RESTRICT ORDINARY STORAGE OPERATIONS
-- =========================================================

alter policy comment_images_allowed_operations
on storage.objects
using (
  bucket_id <> 'recipe-comment-images'
  or storage.allow_any_operation(
    array['object.upload']::text[]
  )
)
with check (
  bucket_id <> 'recipe-comment-images'
  or storage.allow_any_operation(
    array['object.upload']::text[]
  )
);

-- =========================================================
-- 3. INDEPENDENT OBJECT DELETION BARRIER
-- =========================================================

create policy comment_images_block_direct_delete
on storage.objects
as restrictive
for delete
to public
using (
  bucket_id <> 'recipe-comment-images'
);

-- Prevent overwrite and movement of comment image metadata.
-- Standard reserved uploads use INSERT and upsert: false.

create policy comment_images_block_direct_update
on storage.objects
as restrictive
for update
to public
using (
  bucket_id <> 'recipe-comment-images'
)
with check (
  bucket_id <> 'recipe-comment-images'
);

-- =========================================================
-- 4. PROTECT THE COMMUNITY IMAGE BUCKET
-- =========================================================

create policy comment_images_protect_bucket_delete
on storage.buckets
as restrictive
for delete
to public
using (
  id <> 'recipe-comment-images'
);

create policy comment_images_protect_bucket_update
on storage.buckets
as restrictive
for update
to public
using (
  id <> 'recipe-comment-images'
)
with check (
  id <> 'recipe-comment-images'
);

-- =========================================================
-- 5. DOCUMENT THE SECURITY CONTRACT
-- =========================================================

comment on policy comment_images_block_direct_delete
on storage.objects
is 'Phase H.1: deny direct deletion of community image
objects to all roles subject to RLS. Dedicated worker
authorization requires a separately reviewed migration.';

comment on policy comment_images_block_direct_update
on storage.objects
is 'Prevent direct overwrite and movement of community
image objects. Reserved INSERT uploads remain supported.';

-- No Storage metadata DML.
-- No physical Storage deletion.
-- No new worker privileges.
-- No changes to the technical image reader.
-- No release of application or database processing locks.

notify pgrst, 'reload schema';
