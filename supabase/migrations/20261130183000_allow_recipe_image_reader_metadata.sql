-- =========================================================
-- CociHub
-- AUD-143.6.2.2.C.4
-- Allow metadata lookup for backend image downloads
-- =========================================================

-- Supabase Storage CDN may request object information
-- before delivering an authenticated private object.
--
-- Allow that specific read operation without granting
-- additional table privileges or role memberships.


-- =========================================================
-- 1. PERMISSIVE READ POLICY
-- =========================================================

alter policy recipe_images_backend_reader

on storage.objects

using (

  bucket_id = 'recipe-images'

  and name ~
    '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main\.(jpg|jpeg|png|webp)$'

  and storage.allow_any_operation(

    array[
      'object.get_authenticated',
      'object.get_authenticated_info'
    ]::text[]

  )

);


-- =========================================================
-- 2. RESTRICTIVE READ GUARD
-- =========================================================

alter policy recipe_images_backend_reader_guard

on storage.objects

using (

  bucket_id = 'recipe-images'

  and name ~
    '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main\.(jpg|jpeg|png|webp)$'

  and storage.allow_any_operation(

    array[
      'object.get_authenticated',
      'object.get_authenticated_info'
    ]::text[]

  )

)

with check (false);


-- No changes to ordinary user policies.
-- No additional table privileges.
-- No signed URL operations.
-- No write operations.
