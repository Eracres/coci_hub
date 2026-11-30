-- =========================================================
-- CociHub
-- AUD-143.2
-- Recipe image read authorization
-- =========================================================


-- =========================================================
-- 1. INDEPENDENT READ AUTHORIZATION
-- =========================================================

create function public.can_read_recipe_image_object(
  p_name text
)

returns boolean

language plpgsql
stable
security definer
set search_path = ''

as $function$
declare

  v_recipe_id uuid;

begin

  /* =======================================================
     VALIDATE CANONICAL OBJECT PATH
  ======================================================= */

  if p_name is null

    or p_name !~
      '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main\.(jpg|jpeg|png|webp)$'

  then

    return false;

  end if;


  /* =======================================================
     EXTRACT RECIPE IDENTIFIER
  ======================================================= */

  v_recipe_id :=
    split_part(p_name, '/', 2)::uuid;


  /* =======================================================
     CHECK RECIPE AND IMAGE VISIBILITY
  ======================================================= */

  return exists (

    select 1

    from public.recipes as recipe

    where recipe.id = v_recipe_id

      and recipe.image_path = p_name

      and (

        recipe.status =
          'published'::public.recipe_status

        or recipe.author_id = (
          select auth.uid()
        )

        or public.is_admin()

      )

  );

end;
$function$;


-- =========================================================
-- 2. FUNCTION OWNERSHIP
-- =========================================================

alter function
  public.can_read_recipe_image_object(text)

owner to postgres;


-- =========================================================
-- 3. EXECUTION PERMISSIONS
-- =========================================================

revoke all

on function
  public.can_read_recipe_image_object(text)

from public, anon, authenticated, service_role;


grant execute

on function
  public.can_read_recipe_image_object(text)

to anon, authenticated;


-- =========================================================
-- 4. STORAGE READ POLICY
-- =========================================================

create policy recipe_images_authorized_read

on storage.objects

as permissive

for select

to anon, authenticated

using (

  bucket_id = 'recipe-images'

  and public.can_read_recipe_image_object(name)

);


-- =========================================================
-- 5. DOCUMENTATION
-- =========================================================

comment on function
  public.can_read_recipe_image_object(text)

is
  'Authorizes reading the registered canonical main
   image of a published recipe, an owned recipe,
   or a recipe accessible to an administrator.';


-- =========================================================
-- IMPORTANT
--
-- Existing image editing policies remain unchanged.
--
-- The recipe-images bucket remains public until all
-- application consumers have been adapted.
-- =========================================================