-- =========================================================
-- CociHub
-- AUD-095
-- Restrict automatic food keyword resolution
-- =========================================================

do $migration$

declare

  v_definition text;
  v_modified text;

  v_changes bigint;

  v_pattern text :=
    $regex$public\.food_term_contains_keyword\(\s*p_value,\s*food_keyword\.keyword\s*\)$regex$;

begin

  -- =======================================================
  -- 1. PROTECT THE IMPACT CHECK AGAINST CONCURRENT WRITES
  -- =======================================================

  perform set_config('lock_timeout', '5s', true);

  lock table

    public.food_items,
    public.food_aliases,
    public.food_keywords,
    public.ingredients

  in share mode;


  -- =======================================================
  -- 2. CAPTURE EXISTING INGREDIENT RESOLUTION
  -- =======================================================

  create temporary table aud095_resolution_before

  on commit drop

  as

  select
    ingredient.name,
    resolution.resolution_status,
    resolution.food_item_id,
    resolution.matched_by

  from (
    select distinct name
    from public.ingredients
  ) ingredient

  cross join lateral
    public.resolve_food_catalog_item(
      ingredient.name
    ) resolution;


  -- =======================================================
  -- 3. VERIFY EXPECTED RESOLVER SOURCE
  -- =======================================================

  v_definition := pg_get_functiondef(
    'public.resolve_food_catalog_item(text)'::regprocedure
  );

  if (
    select count(*)
    from regexp_matches(
      v_definition,
      v_pattern,
      'g'
    )
  ) <> 1 then

    raise exception
      'Unexpected food keyword resolver definition';

  end if;


  -- =======================================================
  -- 4. REPLACE PARTIAL MATCH WITH EXACT NORMALIZED MATCH
  -- =======================================================

  v_modified := regexp_replace(

    v_definition,

    v_pattern,

    'food_keyword.normalized_keyword =
      public.normalize_food_term(p_value)'

  );

  if v_modified = v_definition then

    raise exception
      'Food keyword resolver was not modified';

  end if;

  execute v_modified;


  -- =======================================================
  -- 5. VERIFY EXISTING INGREDIENT RESOLUTION
  -- =======================================================

  select count(*)

  into v_changes

  from pg_temp.aud095_resolution_before previous

  cross join lateral
    public.resolve_food_catalog_item(
      previous.name
    ) current_resolution

  where previous.resolution_status
    is distinct from
      current_resolution.resolution_status

    or previous.food_item_id
      is distinct from
        current_resolution.food_item_id

    or previous.matched_by
      is distinct from
        current_resolution.matched_by;


  -- =======================================================
  -- 6. FAIL SAFELY IF EXISTING CLASSIFICATION CHANGES
  -- =======================================================

  if v_changes <> 0 then

    raise exception
      'AUD-095: % existing ingredient resolutions would change. Review required before migration.',
      v_changes;

  end if;

  raise notice
    'AUD-095: existing ingredient resolutions preserved';

end;

$migration$;


comment on function
public.resolve_food_catalog_item(text)

is 'Resolves canonical names, aliases and keywords using exact normalized matches. Partial keyword matches are not deterministic allergen evidence. AUD-095.';


-- The original partial matching helper remains available
-- for future non-deterministic classification suggestions.
--
-- It is no longer used by the automatic food resolver.
--
-- Existing food catalog data and permissions are preserved.
-- No global allergen refresh is required when the
-- existing ingredient resolution remains unchanged.
