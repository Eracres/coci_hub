-- =========================================================
-- CociHub
-- Public recipe allergen coverage
-- =========================================================

create function
public.get_public_recipe_allergen_coverage(
  p_recipe_id uuid
)

returns jsonb

language sql
stable
security definer

set search_path = ''

as $function$

  with published_recipe as (

    select id

    from public.recipes

    where id = p_recipe_id
      and status = 'published'

  ),

  ingredient_resolution as materialized (

    select

      resolution.resolution_status,

      (
        food.allergen_reviewed_at is not null

        and food.allergen_reviewed_by is not null
      ) as reviewed

    from published_recipe recipe

    join public.ingredient_groups ingredient_group
      on ingredient_group.recipe_id = recipe.id

    join public.ingredients ingredient
      on ingredient.ingredient_group_id =
        ingredient_group.id

    cross join lateral
      public.resolve_food_catalog_item(
        ingredient.name
      ) resolution

    left join public.food_items food
      on food.id = resolution.food_item_id

  ),

  coverage as (

    select

      count(*) as total,

      count(*) filter (
        where resolution_status = 'matched'
          and reviewed
      ) as matched_reviewed,

      count(*) filter (
        where resolution_status = 'matched'
          and not reviewed
      ) as matched_pending_review,

      count(*) filter (
        where resolution_status = 'unknown'
      ) as unknown,

      count(*) filter (
        where resolution_status = 'ambiguous'
      ) as ambiguous,

      count(*) filter (
        where resolution_status = 'invalid'
      ) as invalid

    from ingredient_resolution

  )

  select jsonb_build_object(

    'total', coverage.total,

    'matchedReviewed',
      coverage.matched_reviewed,

    'matchedPendingReview',
      coverage.matched_pending_review,

    'unknown', coverage.unknown,

    'ambiguous', coverage.ambiguous,

    'invalid', coverage.invalid

  )

  from published_recipe

  cross join coverage;

$function$;


revoke all on function
public.get_public_recipe_allergen_coverage(uuid)

from public, anon, authenticated, service_role;


grant execute on function
public.get_public_recipe_allergen_coverage(uuid)

to anon, authenticated;


comment on function
public.get_public_recipe_allergen_coverage(uuid)

is 'Returns aggregate catalog review coverage exclusively for published recipes. Coverage does not establish allergen absence.';


-- Existing automatic and manual allergen evidence remains unchanged.
-- Unpublished and nonexistent recipes return NULL.
