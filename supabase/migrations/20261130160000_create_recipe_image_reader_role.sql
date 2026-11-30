-- =========================================================
-- CociHub
-- AUD-143.6.2.2.A
-- Dedicated recipe image reader role
-- =========================================================

-- =========================================================
-- 1. SAFETY PRECONDITIONS
-- =========================================================

do $migration$
begin

  if exists (
    select 1
    from pg_roles
    where rolname = 'cocihub_image_reader'
  ) then

    raise exception
      'Recipe image reader role already exists';

  end if;

  if not exists (
    select 1
    from storage.buckets
    where id = 'recipe-images'
      and public = false
  ) then

    raise exception
      'Recipe images bucket must be private';

  end if;

  if to_regprocedure(
    'storage.allow_any_operation(text[])'
  ) is null then

    raise exception
      'Required Storage operation helper unavailable';

  end if;

end;
$migration$;


-- =========================================================
-- 2. CREATE RESTRICTED DATABASE ROLE
-- =========================================================

create role cocihub_image_reader

  nologin
  noinherit
  nosuperuser
  nocreatedb
  nocreaterole
  noreplication
  nobypassrls;


-- Allow the API authenticator to assume this role
-- when presented with a valid authorized JWT.

grant cocihub_image_reader
to authenticator;


-- =========================================================
-- 3. MINIMUM STORAGE PRIVILEGES
-- =========================================================

grant usage
on schema storage
to cocihub_image_reader;

grant select
on table storage.objects
to cocihub_image_reader;

grant execute
on function storage.allow_any_operation(text[])
to cocihub_image_reader;


-- =========================================================
-- 4. PERMISSIVE READ POLICY
-- =========================================================

create policy recipe_images_backend_reader

on storage.objects

as permissive

for select

to cocihub_image_reader

using (

  bucket_id = 'recipe-images'

  and name ~
    '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main\.(jpg|jpeg|png|webp)$'

  and storage.allow_any_operation(

    array[
      'object.get_authenticated'
    ]::text[]

  )

);


-- =========================================================
-- 5. ADDITIONAL RESTRICTIVE POLICY
-- =========================================================

create policy recipe_images_backend_reader_guard

on storage.objects

as restrictive

for all

to cocihub_image_reader

using (

  bucket_id = 'recipe-images'

  and name ~
    '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main\.(jpg|jpeg|png|webp)$'

  and storage.allow_any_operation(

    array[
      'object.get_authenticated'
    ]::text[]

  )

)

with check (false);


-- =========================================================
-- 6. DOCUMENTATION
-- =========================================================

comment on role cocihub_image_reader is
  'CociHub backend role for restricted recipe image downloads.
   Must not be assigned to ordinary application users.';


-- Existing user policies remain unchanged until
-- backend authentication and delivery are validated.
