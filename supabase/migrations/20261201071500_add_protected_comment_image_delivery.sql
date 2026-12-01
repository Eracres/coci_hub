-- =========================================================
-- CociHub
-- Protected community image delivery
-- Phase A: application endpoint and restricted reader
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

  if not exists (
    select 1
    from pg_roles
    where rolname = 'cocihub_image_reader'
  ) then
    raise exception 'Technical image reader unavailable';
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
  ) <> 2 then
    raise exception 'Technical reader policies unavailable';
  end if;

end;
$migration$;


-- =========================================================
-- APPLICATION AUTHORIZATION
-- =========================================================

create function
public.can_read_comment_image_object(
  p_name text
)

returns boolean

language plpgsql
stable
security definer

set search_path = ''

as $function$

declare

  v_comment_id uuid;

begin

  if p_name is null

    or p_name !~
      '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'

  then

    return false;

  end if;


  v_comment_id :=
    split_part(p_name, '/', 2)::uuid;


  return exists (

    select 1

    from public.recipe_comments c

    join public.recipes r
      on r.id = c.recipe_id

    where c.id = v_comment_id

      and p_name = any(c.image_paths)

      and cocihub_private.is_comment_image_path(
        p_name,
        c.user_id,
        c.id
      ) is true

      and (

        (
          c.is_hidden = false
          and r.status = 'published'
        )

        or (

          auth.uid() is not null

          and public.is_admin() is true

        )

      )

      and not exists (

        select 1

        from
          cocihub_private.comment_image_cleanup_queue q

        where q.path = p_name

      )

  );

end;

$function$;


revoke all on function
public.can_read_comment_image_object(text)

from public, anon, authenticated, service_role,
     cocihub_image_reader;


grant execute on function
public.can_read_comment_image_object(text)

to anon, authenticated;


-- =========================================================
-- EXTEND THE EXISTING TECHNICAL READER
--
-- Preserve the existing recipe image permissions.
-- Allow only authenticated binary and metadata downloads
-- for canonical paths in the two image buckets.
-- =========================================================

alter policy recipe_images_backend_reader

on storage.objects

using (

  (

    (
      bucket_id = 'recipe-images'

      and name ~
        '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main\.(jpg|jpeg|png|webp)$'
    )

    or

    (
      bucket_id = 'recipe-comment-images'

      and name ~
        '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'
    )

  )

  and storage.allow_any_operation(

    array[
      'object.get_authenticated',
      'object.get_authenticated_info'
    ]::text[]

  )

);


alter policy recipe_images_backend_reader_guard

on storage.objects

using (

  (

    (
      bucket_id = 'recipe-images'

      and name ~
        '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main\.(jpg|jpeg|png|webp)$'
    )

    or

    (
      bucket_id = 'recipe-comment-images'

      and name ~
        '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'
    )

  )

  and storage.allow_any_operation(

    array[
      'object.get_authenticated',
      'object.get_authenticated_info'
    ]::text[]

  )

)

with check (false);


-- Phase B will block ordinary direct Storage downloads
-- after endpoint integration is verified.
-- Existing uploads and deletions remain unchanged.
