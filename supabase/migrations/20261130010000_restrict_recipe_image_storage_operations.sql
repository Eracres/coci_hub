-- =========================================================
-- CociHub
-- AUD-143.5.1
-- Restrict recipe image Storage operations
-- =========================================================

do $migration$
begin

  if to_regprocedure(
    'storage.allow_any_operation(text[])'
  ) is null then

    raise exception
      'Required Storage operation helper is unavailable';

  end if;

  if not exists (
    select 1
    from storage.buckets
    where id = 'recipe-images'
  ) then

    raise exception
      'Recipe images bucket does not exist';

  end if;

end;
$migration$;


-- =========================================================
-- Restrictive policy.
--
-- Existing permissive policies still determine which
-- user can access each object.
--
-- This additional policy restricts the permitted
-- Storage API operations.
-- =========================================================

create policy recipe_images_allowed_operations

on storage.objects

as restrictive

for all

to anon, authenticated

using (

  bucket_id <> 'recipe-images'

  or storage.allow_any_operation(

    array[
      'object.get_authenticated',
      'object.get_authenticated_info',
      'object.head_authenticated_info',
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
      'object.get_authenticated',
      'object.get_authenticated_info',
      'object.head_authenticated_info',
      'object.upload',
      'object.upload_update',
      'object.delete',
      'object.delete_many'
    ]::text[]

  )

);


-- =========================================================
-- Bucket visibility must be changed through the
-- Supabase Storage Dashboard or Storage API.
--
-- Existing objects must not be deleted or moved.
-- =========================================================
