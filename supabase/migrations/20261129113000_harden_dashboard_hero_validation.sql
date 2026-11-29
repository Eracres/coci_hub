-- =========================================================
-- CociHub
-- AUD-139
-- Harden dashboard hero reference validation
-- =========================================================


create or replace function public.set_my_dashboard_hero(
  p_hero_type text,
  p_hero_value text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_hero_type text;
  v_hero_value text;
  v_recipe_id uuid;
begin

  -- =======================================================
  -- AUTHENTICATION
  -- =======================================================

  v_user_id := auth.uid();

  if v_user_id is null then
    raise exception 'Authentication required'
      using errcode = '42501';
  end if;


  -- =======================================================
  -- NORMALIZATION
  -- =======================================================

  v_hero_type := nullif(
    btrim(p_hero_type),
    ''
  );

  v_hero_value := nullif(
    btrim(p_hero_value),
    ''
  );


  -- =======================================================
  -- RESET TO AUTOMATIC HERO
  -- =======================================================

  if v_hero_type is null
    and v_hero_value is null
  then

    update public.profiles
    set
      dashboard_hero_type = null,
      dashboard_hero_value = null,
      updated_at = now()
    where id = v_user_id;

    if not found then
      raise exception 'Profile not found'
        using errcode = 'P0002';
    end if;

    return;

  end if;


  -- =======================================================
  -- GENERAL VALIDATION
  -- =======================================================

  if v_hero_type is null
    or v_hero_value is null
  then

    raise exception
      'Hero type and value must be provided together'
      using errcode = '22023';

  end if;


  if v_hero_type not in (
    'preset',
    'recipe',
    'custom'
  ) then

    raise exception 'Invalid dashboard hero type'
      using errcode = '22023';

  end if;


  if char_length(v_hero_value) > 500 then

    raise exception 'Dashboard hero value is too long'
      using errcode = '22023';

  end if;


  -- =======================================================
  -- PRESET VALIDATION
  --
  -- Keep synchronized with:
  -- src/config/profile-hero-presets.ts
  -- =======================================================

  if v_hero_type = 'preset' then

    if v_hero_value not in (
      'mediterranean-table',
      'traditional-stove',
      'herbs-and-garden',
      'artisan-bakery',
      'rustic-pantry',
      'mexican-kitchen'
    ) then

      raise exception 'Invalid dashboard hero preset'
        using errcode = '22023';

    end if;

  end if;


  -- =======================================================
  -- RECIPE VALIDATION
  -- =======================================================

  if v_hero_type = 'recipe' then

    begin

      v_recipe_id := v_hero_value::uuid;

    exception

      when invalid_text_representation then

        raise exception 'Invalid recipe identifier'
          using errcode = '22023';

    end;


    if not exists (

      select 1

      from public.recipes as recipe

      where recipe.id = v_recipe_id

        and recipe.author_id = v_user_id

        and nullif(
          btrim(recipe.image_path),
          ''
        ) is not null

    ) then

      raise exception
        'Recipe cannot be used as dashboard hero'
        using errcode = '22023';

    end if;


    -- Store the canonical UUID representation.

    v_hero_value := v_recipe_id::text;

  end if;


  -- =======================================================
  -- CUSTOM IMAGE PATH VALIDATION
  --
  -- Must match the existing Storage policies.
  -- =======================================================

  if v_hero_type = 'custom' then

    if v_hero_value !~ (

      '^' ||
      v_user_id::text ||
      '/hero-[0-9]{13}\.webp$'

    ) then

      raise exception
        'Invalid custom dashboard hero path'
        using errcode = '22023';

    end if;


    -- =====================================================
    -- STORAGE OBJECT EXISTENCE
    -- =====================================================

    if not exists (

      select 1

      from storage.objects as object

      where object.bucket_id = 'profile-hero-images'

        and object.name = v_hero_value

    ) then

      raise exception
        'Custom dashboard hero image does not exist'
        using errcode = '22023';

    end if;

  end if;


  -- =======================================================
  -- UPDATE PROFILE
  -- =======================================================

  update public.profiles
  set
    dashboard_hero_type = v_hero_type,
    dashboard_hero_value = v_hero_value,
    updated_at = now()
  where id = v_user_id;


  if not found then

    raise exception 'Profile not found'
      using errcode = 'P0002';

  end if;

end;
$function$;


-- =========================================================
-- FUNCTION OWNERSHIP
-- =========================================================

alter function public.set_my_dashboard_hero(text, text)
owner to postgres;


-- =========================================================
-- EXECUTION PERMISSIONS
-- =========================================================

revoke all
on function public.set_my_dashboard_hero(text, text)
from public, anon, authenticated;

grant execute
on function public.set_my_dashboard_hero(text, text)
to authenticated;


-- =========================================================
-- DOCUMENTATION
-- =========================================================

comment on function public.set_my_dashboard_hero(text, text)
is
  'Updates the authenticated user dashboard hero.
   Validates allowed presets, recipe ownership,
   custom image paths and Storage object existence.';