-- =========================================================
-- CociHub
-- Optimize global automatic allergen synchronization
-- =========================================================


-- =========================================================
-- 1. VERIFY PREVIOUS FUNCTIONALITY
-- =========================================================

do $migration$
begin

  if strpos(

    pg_get_functiondef(
      'public.admin_refresh_all_recipe_automatic_allergens()'::regprocedure
    ),

    'public.sync_recipe_automatic_allergens'

  ) = 0 then

    raise exception 'Unexpected global refresh definition';

  end if;


  if strpos(

    pg_get_functiondef(
      'public.sync_recipe_automatic_allergens(uuid)'::regprocedure
    ),

    'v_detected_ids'

  ) = 0 then

    raise exception 'Previous evidence optimization unavailable';

  end if;

end;
$migration$;


-- =========================================================
-- 2. SET-BASED GLOBAL REFRESH
-- =========================================================

create or replace function
public.admin_refresh_all_recipe_automatic_allergens()

returns integer

language plpgsql
volatile
security definer

set search_path = ''

as $function$

declare

  v_locked_ids uuid[];

  v_changed_rows bigint;

begin

  -- Explicit administrator authorization.

  if auth.uid() is null
    or public.is_admin() is not true
  then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  -- =======================================================
  -- ACQUIRE RECIPE LOCKS
  --
  -- Preserve the locking semantics established in AUD-138.
  -- Lock recipes in deterministic UUID order.
  -- Only process recipes included in this locked set.
  -- =======================================================

  select coalesce(

    array_agg(locked.id order by locked.id),

    array[]::uuid[]

  )

  into v_locked_ids

  from (

    select recipe.id

    from public.recipes recipe

    order by recipe.id

    for no key update

  ) locked;


  if cardinality(v_locked_ids) = 0 then

    return 0;

  end if;


  -- =======================================================
  -- RESOLVE AUTOMATIC EVIDENCE ONCE
  -- =======================================================

  with expected as materialized (

    select distinct

      g.recipe_id,

      a.allergen_id

    from public.ingredient_groups g

    join public.ingredients i

      on i.ingredient_group_id = g.id

    cross join lateral

      public.resolve_food_catalog_item(i.name) r

    join public.food_allergens a

      on a.food_item_id = r.food_item_id

    where g.recipe_id = any(v_locked_ids)

      and r.resolution_status = 'matched'

  ),


  -- =======================================================
  -- ADD OR RESTORE AUTOMATIC EVIDENCE
  -- =======================================================

  upserted as (

    insert into public.recipe_allergens as existing (

      recipe_id,

      allergen_id,

      presence,

      manual_presence,

      detected_present

    )

    select

      e.recipe_id,

      e.allergen_id,

      'present'::public.allergen_presence,

      null::public.allergen_presence,

      true

    from expected e

    on conflict (recipe_id, allergen_id)

    do update

    set

      detected_present = true,

      presence = 'present'::public.allergen_presence

    where existing.detected_present = false

    returning 1

  ),


  -- =======================================================
  -- RESTORE MANUAL EVIDENCE
  -- =======================================================

  downgraded as (

    update public.recipe_allergens a

    set

      detected_present = false,

      presence = a.manual_presence

    where a.recipe_id = any(v_locked_ids)

      and a.detected_present = true

      and a.manual_presence is not null

      and not exists (

        select 1

        from expected e

        where e.recipe_id = a.recipe_id

          and e.allergen_id = a.allergen_id

      )

    returning 1

  ),


  -- =======================================================
  -- REMOVE OBSOLETE AUTOMATIC-ONLY EVIDENCE
  -- =======================================================

  deleted as (

    delete from public.recipe_allergens a

    where a.recipe_id = any(v_locked_ids)

      and a.detected_present = true

      and a.manual_presence is null

      and not exists (

        select 1

        from expected e

        where e.recipe_id = a.recipe_id

          and e.allergen_id = a.allergen_id

      )

    returning 1

  )


  select

    (select count(*) from upserted)

    + (select count(*) from downgraded)

    + (select count(*) from deleted)

  into v_changed_rows;


  -- Preserve the existing return contract:
  -- number of recipes refreshed, not changed rows.

  return cardinality(v_locked_ids);

end;

$function$;


comment on function
public.admin_refresh_all_recipe_automatic_allergens()

is 'Admin-only set-based global allergen refresh with ordered recipe locks and preservation of manual evidence.';


-- Existing RPC signature and grants remain unchanged.
-- Unchanged evidence rows are not rewritten.
-- No catalog data is modified by this migration itself.
