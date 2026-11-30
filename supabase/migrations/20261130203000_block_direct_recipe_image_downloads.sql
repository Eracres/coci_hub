-- =========================================================
-- CociHub
-- AUD-143.6.2.2.G
-- Block direct user recipe image downloads
-- =========================================================

do $migration$
begin

  if not exists (
    select 1
    from storage.buckets
    where id = 'recipe-images'
      and public = false
  ) then
    raise exception 'Recipe images bucket must be private';
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'recipe_images_backend_reader'
  ) then
    raise exception 'Backend reader policy unavailable';
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'recipe_images_backend_reader_guard'
  ) then
    raise exception 'Backend reader guard unavailable';
  end if;

end;
$migration$;


-- Keep ordinary user write operations.
-- Block direct downloads, metadata reads and signed URLs.

alter policy recipe_images_allowed_operations

on storage.objects

using (

  bucket_id <> 'recipe-images'

  or storage.allow_any_operation(

    array[
      'object.upload',
      'object.upload_update',
      'object.delete',
      'object.delete_many'
    ]::text[]

  )

)

with check (

  bucket_id <> 'recipe-images'

  or storage.allow_any_operation(

    array[
      'object.upload',
      'object.upload_update',
      'object.delete',
      'object.delete_many'
    ]::text[]

  )

);


-- Public visibility is now evaluated by the application
-- endpoint, not by direct user Storage downloads.

drop policy recipe_images_authorized_read
on storage.objects;


-- Preserve:
-- Dedicated backend reader policies.
-- Administrative write policies.
-- Community write policies.
-- Policies belonging to other buckets.
-- Application authorization RPC.
