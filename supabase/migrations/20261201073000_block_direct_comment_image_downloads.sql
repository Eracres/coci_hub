-- =========================================================
-- CociHub
-- Block direct community image downloads
-- =========================================================

do $migration$
begin

  if not exists (
    select 1
    from storage.buckets
    where id = 'recipe-comment-images'
      and public = false
  ) then
    raise exception 'Comment image bucket must be private';
  end if;

  if to_regprocedure(
    'public.can_read_comment_image_object(text)'
  ) is null then
    raise exception 'Application authorization unavailable';
  end if;

  if (
    select count(*)
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname in (
        'recipe_images_backend_reader',
        'recipe_images_backend_reader_guard',
        'Public can read visible recipe comment images',
        'Admins can read recipe comment images',
        'Users can read own recipe comment images'
      )
  ) <> 5 then
    raise exception 'Unexpected Storage policies';
  end if;

  if (
    select count(*)
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname in (
        'recipe_images_backend_reader',
        'recipe_images_backend_reader_guard'
      )
      and qual like '%recipe-comment-images%'
  ) <> 2 then
    raise exception 'Technical reader extension unavailable';
  end if;

end;
$migration$;


-- =========================================================
-- 1. RESTRICT ORDINARY STORAGE OPERATIONS
-- =========================================================

create policy comment_images_allowed_operations

on storage.objects

as restrictive

for all

to anon, authenticated

using (

  bucket_id <> 'recipe-comment-images'

  or storage.allow_any_operation(

    array[
      'object.upload',
      'object.upload_update',
      'object.sign_upload_url',
      'object.upload_signed',
      'object.delete',
      'object.delete_many'
    ]::text[]

  )

)

with check (

  bucket_id <> 'recipe-comment-images'

  or storage.allow_any_operation(

    array[
      'object.upload',
      'object.upload_update',
      'object.sign_upload_url',
      'object.upload_signed',
      'object.delete',
      'object.delete_many'
    ]::text[]

  )

);


-- =========================================================
-- 2. REMOVE PUBLIC DIRECT READ ACCESS
-- =========================================================

drop policy "Public can read visible recipe comment images"

on storage.objects;


-- Preserve owner/admin SELECT policies because Storage
-- can require SELECT privileges during write operations.
--
-- The restrictive policy prevents those policies from
-- authorizing ordinary downloads, listing or read signing.
--
-- No additional write permissions are granted.
-- Existing technical reader policies remain unchanged.
-- No other bucket is modified.
-- No physical Storage objects are deleted.
