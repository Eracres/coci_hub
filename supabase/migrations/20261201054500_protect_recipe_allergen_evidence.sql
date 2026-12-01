-- =========================================================
-- CociHub
-- Recipe allergen evidence integrity and synchronization
-- =========================================================


-- =========================================================
-- 1. MANUAL ALLERGEN VALIDATION
-- =========================================================

create or replace function public.replace_recipe_allergens(

  p_recipe_id uuid,

  p_allergens jsonb

)

returns void

language plpgsql
security definer
set search_path = ''

as $function$

declare

  v_allergens jsonb;

  v_ids uuid[];

begin

  if public.lock_recipe_for_edit(p_recipe_id)
    is not true
  then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  v_allergens :=
    coalesce(p_allergens, '[]'::jsonb);


  if jsonb_typeof(v_allergens) <> 'array' then

    raise exception 'Recipe allergens must be a JSON array'
      using errcode = '22023';

  end if;


  if jsonb_array_length(v_allergens) > 64 then

    raise exception 'Too many recipe allergens'
      using errcode = '22023';

  end if;


  -- Validate every item before changing stored evidence.

  if exists (

    select 1

    from jsonb_array_elements(v_allergens) e(value)

    where jsonb_typeof(e.value)
      is distinct from 'object'

      or jsonb_typeof(e.value -> 'allergenId')
        is distinct from 'string'

      or coalesce(
        e.value ->> 'allergenId',
        ''
      ) !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'

      or jsonb_typeof(e.value -> 'presence')
        is distinct from 'string'

      or coalesce(
        e.value ->> 'presence',
        ''
      ) not in ('present', 'possible')

  ) then

    raise exception 'Invalid recipe allergen entry'
      using errcode = '22023';

  end if;


  select coalesce(

    array_agg(
      (e.value ->> 'allergenId')::uuid
    ),

    array[]::uuid[]

  )

  into v_ids

  from jsonb_array_elements(v_allergens) e(value);


  -- UUID comparison also detects case-variant duplicates.

  if cardinality(v_ids) <> (

    select count(distinct id)
    from unnest(v_ids) ids(id)

  ) then

    raise exception 'Duplicate recipe allergens'
      using errcode = '22023';

  end if;


  if exists (

    select 1

    from unnest(v_ids) ids(id)

    where not exists (

      select 1
      from public.allergens a
      where a.id = ids.id

    )

  ) then

    raise exception 'One or more allergens do not exist'
      using errcode = '22023';

  end if;


  -- Remove only obsolete purely manual evidence.

  delete from public.recipe_allergens a

  where a.recipe_id = p_recipe_id

    and a.detected_present = false

    and not (a.allergen_id = any(v_ids));


  -- Clear obsolete manual evidence without removing
  -- automatically detected allergens.

  update public.recipe_allergens a

  set manual_presence = null

  where a.recipe_id = p_recipe_id

    and a.detected_present = true

    and a.manual_presence is not null

    and not (a.allergen_id = any(v_ids));


  -- Insert or update the current manual declarations.
  -- Unchanged rows are not rewritten.

  insert into public.recipe_allergens as existing (

    recipe_id,

    allergen_id,

    presence,

    manual_presence,

    detected_present

  )

  select

    p_recipe_id,

    (e.value ->> 'allergenId')::uuid,

    (e.value ->> 'presence')::public.allergen_presence,

    (e.value ->> 'presence')::public.allergen_presence,

    false

  from jsonb_array_elements(v_allergens) e(value)

  on conflict (recipe_id, allergen_id)

  do update

  set

    manual_presence = excluded.manual_presence,

    presence = case

      when existing.detected_present then

        'present'::public.allergen_presence

      else excluded.manual_presence

    end

  where existing.manual_presence

    is distinct from excluded.manual_presence;

end;

$function$;


-- =========================================================
-- 2. AUTOMATIC ALLERGEN SYNCHRONIZATION
-- =========================================================

create or replace function
public.sync_recipe_automatic_allergens(

  p_recipe_id uuid

)

returns void

language plpgsql
security definer
set search_path = ''

as $function$

declare

  v_detected_ids uuid[];

begin

  if public.lock_recipe_for_edit(p_recipe_id)
    is not true
  then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  -- Resolve the ingredients once and reuse the result
  -- during every evidence synchronization operation.

  select coalesce(

    array_agg(distinct a.allergen_id),

    array[]::uuid[]

  )

  into v_detected_ids

  from public.ingredient_groups g

  join public.ingredients i
    on i.ingredient_group_id = g.id

  cross join lateral
    public.resolve_food_catalog_item(i.name) r

  join public.food_allergens a
    on a.food_item_id = r.food_item_id

  where g.recipe_id = p_recipe_id

    and r.resolution_status = 'matched';


  -- Add or restore automatic evidence.

  insert into public.recipe_allergens as existing (

    recipe_id,

    allergen_id,

    presence,

    manual_presence,

    detected_present

  )

  select

    p_recipe_id,

    detected.id,

    'present'::public.allergen_presence,

    null::public.allergen_presence,

    true

  from unnest(v_detected_ids) detected(id)

  on conflict (recipe_id, allergen_id)

  do update

  set

    detected_present = true,

    presence = 'present'::public.allergen_presence

  where existing.detected_present = false;


  -- Restore the manual declaration when automatic
  -- evidence disappears.

  update public.recipe_allergens a

  set

    detected_present = false,

    presence = a.manual_presence

  where a.recipe_id = p_recipe_id

    and a.detected_present = true

    and a.manual_presence is not null

    and not (
      a.allergen_id = any(v_detected_ids)
    );


  -- Remove only obsolete automatic-only evidence.

  delete from public.recipe_allergens a

  where a.recipe_id = p_recipe_id

    and a.detected_present = true

    and a.manual_presence is null

    and not (
      a.allergen_id = any(v_detected_ids)
    );

end;

$function$;


-- =========================================================
-- 3. BOUNDED INGREDIENT ANALYSIS
-- =========================================================

do $migration$

declare

  v_definition text;

  v_modified text;

  v_guard text := $guard$

    if jsonb_array_length(v_ingredient_names) > 500 then

      raise exception 'Too many ingredients to analyze'
        using errcode = '22023';

    end if;


    if exists (

      select 1

      from jsonb_array_elements_text(
        v_ingredient_names
      ) element(value)

      where char_length(element.value) > 120

    ) then

      raise exception 'Ingredient name is too long'
        using errcode = '22023';

    end if;

  $guard$;

begin

  v_definition := pg_get_functiondef(

    'public.analyze_recipe_ingredient_allergens(jsonb)'::regprocedure

  );


  if (

    select count(*)

    from regexp_matches(
      v_definition,
      'return query',
      'g'
    )

  ) <> 1 then

    raise exception 'Unexpected analyzer definition';

  end if;


  if strpos(
    v_definition,
    'Every ingredient name must be a string'
  ) = 0 then

    raise exception 'Analyzer input validation unavailable';

  end if;


  v_modified := replace(

    v_definition,

    'return query',

    v_guard || E'\n  return query'

  );


  execute v_modified;

end;

$migration$;


comment on function
public.sync_recipe_automatic_allergens(uuid)

is 'Synchronizes automatic allergen evidence with one detection pass, preserving manual evidence and avoiding unnecessary updates.';


-- Existing RPC signatures and grants are preserved.
-- Existing recipe allergen constraints remain active.
-- No catalog review status changes.
-- No existing evidence is removed by the migration itself.
