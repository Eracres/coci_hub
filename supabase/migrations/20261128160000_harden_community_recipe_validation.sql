-- =========================================================
-- CociHub
-- AUD-137
-- Harden community recipe creation and validation
-- =========================================================


-- =========================================================
-- 1. CREATE COMMUNITY RECIPE DRAFT
-- =========================================================

create or replace function public.create_recipe_draft(
  p_title text,
  p_slug text
)
returns table (
  id uuid,
  title varchar,
  slug varchar,
  status public.recipe_status
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_title text;
  v_slug text;
begin

  -- AUTHENTICATION

  v_user_id := auth.uid();

  if v_user_id is null then
    raise exception 'Not authenticated'
      using errcode = '42501';
  end if;


  -- NORMALIZATION

  v_title := regexp_replace(
    coalesce(p_title, ''),
    '^[[:space:]]+|[[:space:]]+$',
    '',
    'g'
  );

  v_slug := regexp_replace(
    coalesce(p_slug, ''),
    '^[[:space:]]+|[[:space:]]+$',
    '',
    'g'
  );


  -- TITLE VALIDATION

  if char_length(v_title) not between 3 and 120 then
    raise exception
      'Recipe title must contain between 3 and 120 characters'
      using errcode = '22023';
  end if;


  -- SLUG VALIDATION

  if char_length(v_slug) not between 3 and 140 then
    raise exception
      'Recipe slug must contain between 3 and 140 characters'
      using errcode = '22023';
  end if;

  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception
      'Recipe slug has an invalid format'
      using errcode = '22023';
  end if;


  -- CREATE CONTROLLED DRAFT

  return query

  insert into public.recipes as recipe (
    author_id,
    title,
    slug,
    status,
    featured
  )
  values (
    v_user_id,
    v_title,
    v_slug,
    'draft'::public.recipe_status,
    false
  )
  returning
    recipe.id,
    recipe.title,
    recipe.slug,
    recipe.status;

end;
$function$;


-- =========================================================
-- 2. UPDATE COMMUNITY RECIPE BASIC INFORMATION
-- =========================================================

create or replace function public.update_my_recipe_basic_info(
  p_recipe_id uuid,
  p_title text,
  p_slug text,
  p_short_description text,
  p_introduction text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_title text;
  v_slug text;
  v_short_description text;
  v_introduction text;
begin

  -- AUTHORIZATION

  if auth.uid() is null
    or not coalesce(
      public.can_edit_recipe(p_recipe_id),
      false
    )
  then
    raise exception 'Not authorized'
      using errcode = '42501';
  end if;


  -- NORMALIZATION

  v_title := regexp_replace(
    coalesce(p_title, ''),
    '^[[:space:]]+|[[:space:]]+$',
    '',
    'g'
  );

  v_slug := regexp_replace(
    coalesce(p_slug, ''),
    '^[[:space:]]+|[[:space:]]+$',
    '',
    'g'
  );

  v_short_description := nullif(
    regexp_replace(
      coalesce(p_short_description, ''),
      '^[[:space:]]+|[[:space:]]+$',
      '',
      'g'
    ),
    ''
  );

  v_introduction := nullif(
    regexp_replace(
      coalesce(p_introduction, ''),
      '^[[:space:]]+|[[:space:]]+$',
      '',
      'g'
    ),
    ''
  );


  -- TITLE VALIDATION

  if char_length(v_title) not between 3 and 120 then
    raise exception
      'Recipe title must contain between 3 and 120 characters'
      using errcode = '22023';
  end if;


  -- SLUG VALIDATION

  if char_length(v_slug) not between 3 and 140 then
    raise exception
      'Recipe slug must contain between 3 and 140 characters'
      using errcode = '22023';
  end if;

  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception
      'Recipe slug has an invalid format'
      using errcode = '22023';
  end if;


  -- SHORT DESCRIPTION VALIDATION

  if v_short_description is null then
    raise exception
      'Recipe short description is required'
      using errcode = '22023';
  end if;

  if char_length(v_short_description) > 180 then
    raise exception
      'Recipe short description cannot exceed 180 characters'
      using errcode = '22023';
  end if;


  -- INTRODUCTION VALIDATION

  if char_length(v_introduction) > 1500 then
    raise exception
      'Recipe introduction cannot exceed 1500 characters'
      using errcode = '22023';
  end if;


  -- UPDATE RECIPE

  update public.recipes
  set
    title = v_title,
    slug = v_slug,
    short_description = v_short_description,
    introduction = v_introduction
  where id = p_recipe_id;

end;
$function$;


-- =========================================================
-- 3. FUNCTION OWNERSHIP
-- =========================================================

alter function public.create_recipe_draft(text, text)
owner to postgres;

alter function public.update_my_recipe_basic_info(
  uuid, text, text, text, text
)
owner to postgres;


-- =========================================================
-- 4. EXECUTION PERMISSIONS
-- =========================================================

revoke all
on function public.create_recipe_draft(text, text)
from public, anon, authenticated;

grant execute
on function public.create_recipe_draft(text, text)
to authenticated;


revoke all
on function public.update_my_recipe_basic_info(
  uuid, text, text, text, text
)
from public, anon, authenticated;

grant execute
on function public.update_my_recipe_basic_info(
  uuid, text, text, text, text
)
to authenticated;