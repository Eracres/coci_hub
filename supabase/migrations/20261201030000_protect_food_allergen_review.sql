-- =========================================================
-- CociHub
-- AUD-093 / AUD-094
-- Protect food allergen review lifecycle
-- =========================================================


-- =========================================================
-- 1. VERIFY EXISTING CATALOG WRITE PROTECTION
-- =========================================================

do $migration$
declare
  v_role text;
  v_table text;
begin

  foreach v_role in array array['anon', 'authenticated']
  loop

    foreach v_table in array array[
      'public.food_items',
      'public.food_aliases',
      'public.food_keywords',
      'public.food_allergens'
    ]
    loop

      if has_any_column_privilege(
        v_role, v_table, 'INSERT'
      )
      or has_any_column_privilege(
        v_role, v_table, 'UPDATE'
      )
      or has_table_privilege(
        v_role, v_table, 'DELETE'
      )
      then
        raise exception
          'Unexpected direct catalog write privileges: % %',
          v_role,
          v_table;
      end if;

    end loop;

  end loop;

end;
$migration$;


-- =========================================================
-- 2. INTERNAL REVIEW SNAPSHOT
--
-- The slug and timestamps are intentionally excluded.
-- =========================================================

create function
public.food_catalog_review_snapshot(p_food_item_id uuid)

returns jsonb

language sql
stable
security invoker

set search_path = ''

as $function$

  select jsonb_build_object(

    'name', food.name,

    'is_active', food.is_active,

    'aliases', (
      select coalesce(
        jsonb_agg(
          a.alias order by a.alias collate "C"
        ),
        '[]'::jsonb
      )
      from public.food_aliases a
      where a.food_item_id = food.id
    ),

    'keywords', (
      select coalesce(
        jsonb_agg(
          k.keyword order by k.keyword collate "C"
        ),
        '[]'::jsonb
      )
      from public.food_keywords k
      where k.food_item_id = food.id
    ),

    'allergens', (
      select coalesce(
        jsonb_agg(
          a.allergen_id order by a.allergen_id
        ),
        '[]'::jsonb
      )
      from public.food_allergens a
      where a.food_item_id = food.id
    )

  )

  from public.food_items food

  where food.id = p_food_item_id;

$function$;


revoke all on function
public.food_catalog_review_snapshot(uuid)
from public, anon, authenticated, service_role;


-- =========================================================
-- 3. UPDATE EXISTING SAVE FUNCTIONS
--
-- Preserve existing validation and authorization.
-- Abort if expected source patterns are not found.
-- =========================================================

do $migration$

declare

  v_signature text;
  v_definition text;
  v_modified text;

  v_timestamp_pattern text :=
    $regex$case\s+when p_mark_allergens_reviewed\s+then now\(\)\s+else null\s+end$regex$;

  v_reviewer_pattern text :=
    $regex$case\s+when p_mark_allergens_reviewed\s+then v_user_id\s+else null\s+end$regex$;

begin

  foreach v_signature in array array[

    'public.admin_save_food_catalog_item(text,text,jsonb,uuid[],uuid,boolean,boolean)',

    'public.admin_save_food_catalog_item_with_keywords_core(text,text,jsonb,jsonb,uuid[],uuid,boolean,boolean)'

  ]

  loop

    v_definition := pg_get_functiondef(
      v_signature::regprocedure
    );


    -- Default to no explicit review confirmation.

    if strpos(
      v_definition,
      'p_mark_allergens_reviewed boolean DEFAULT true'
    ) = 0 then

      raise exception
        'Unexpected review default: %',
        v_signature;

    end if;

    v_definition := replace(
      v_definition,
      'p_mark_allergens_reviewed boolean DEFAULT true',
      'p_mark_allergens_reviewed boolean DEFAULT false'
    );


    -- Store the previously persisted review snapshot.

    if strpos(
      v_definition,
      E'declare\n'
    ) = 0 then

      raise exception
        'Unexpected declaration: %',
        v_signature;

    end if;

    v_definition := replace(
      v_definition,
      E'declare\n',
      E'declare\n  v_previous_review_snapshot jsonb;\n'
    );


    -- Lock existing food before comparing its data.

    if strpos(
      v_definition,
      'if p_food_item_id is not null then'
    ) = 0 then

      raise exception
        'Existing food check unavailable: %',
        v_signature;

    end if;

    v_definition := replace(

      v_definition,

      'if p_food_item_id is not null then',

      $patch$
      if p_food_item_id is not null then

        perform 1
        from public.food_items
        where id = p_food_item_id
        for update;

        if not found then
          raise exception 'Food item not found'
            using errcode = 'P0002';
        end if;

        v_previous_review_snapshot :=
          public.food_catalog_review_snapshot(
            p_food_item_id
          );

      end if;

      if p_food_item_id is not null then
      $patch$

    );


    -- New foods must start without a review.

    v_modified := regexp_replace(
      v_definition,
      v_timestamp_pattern,
      'null'
    );

    if v_modified = v_definition then
      raise exception 'Insert review timestamp not found';
    end if;

    v_definition := v_modified;

    v_modified := regexp_replace(
      v_definition,
      v_reviewer_pattern,
      'null'
    );

    if v_modified = v_definition then
      raise exception 'Insert reviewer not found';
    end if;

    v_definition := v_modified;


    -- Preserve current metadata until all changes are saved.

    v_modified := regexp_replace(
      v_definition,
      v_timestamp_pattern,
      'food.allergen_reviewed_at'
    );

    if v_modified = v_definition then
      raise exception 'Update review timestamp not found';
    end if;

    v_definition := v_modified;

    v_modified := regexp_replace(
      v_definition,
      v_reviewer_pattern,
      'food.allergen_reviewed_by'
    );

    if v_modified = v_definition then
      raise exception 'Update reviewer not found';
    end if;

    v_definition := v_modified;

    if v_definition ~ v_timestamp_pattern
      or v_definition ~ v_reviewer_pattern
    then
      raise exception 'Unexpected remaining review assignments';
    end if;


    -- The core can validate its own canonical keyword
    -- directly, without removing and restoring it.

    if v_signature like '%with_keywords_core%' then

      v_modified := regexp_replace(

        v_definition,

        $regex$if exists\s*\(\s*select 1\s+from jsonb_array_elements_text\(\s*v_keywords\s*\)\s+as keyword_item\(\s*value\s*\)\s+where public.normalize_food_term\(\s*keyword_item.value\s*\)\s*=\s*v_normalized_name\s*\)\s*then\s*raise exception\s*'A food keyword cannot duplicate its canonical name'\s*using errcode = '23505';\s*end if;$regex$,

        '-- Own canonical keyword is allowed.'

      );

      if v_modified = v_definition then
        raise exception 'Canonical keyword rule not found';
      end if;

      v_definition := v_modified;

    end if;


    -- Apply review state after aliases, keywords and
    -- allergen associations have been persisted.

    v_modified := regexp_replace(

      v_definition,

      $regex$perform\s+public.admin_refresh_all_recipe_automatic_allergens\(\);$regex$,

      $patch$
      if p_food_item_id is not null then

        if v_previous_review_snapshot
          is distinct from
          public.food_catalog_review_snapshot(v_food_item_id)
        then

          update public.food_items
          set
            allergen_reviewed_at = null,
            allergen_reviewed_by = null
          where id = v_food_item_id;

        elsif p_mark_allergens_reviewed is true then

          update public.food_items
          set
            allergen_reviewed_at = now(),
            allergen_reviewed_by = v_user_id
          where id = v_food_item_id;

        end if;

      end if;

      perform public.admin_refresh_all_recipe_automatic_allergens();
      $patch$

    );

    if v_modified = v_definition then
      raise exception 'Catalog refresh anchor not found';
    end if;

    execute v_modified;

  end loop;

end;

$migration$;


-- =========================================================
-- 4. PUBLIC KEYWORD SAVE WRAPPER
--
-- Pass the complete keyword set to the protected core.
-- =========================================================

create or replace function
public.admin_save_food_catalog_item_with_keywords(

  p_name text,
  p_slug text,
  p_aliases jsonb,
  p_keywords jsonb,
  p_allergen_ids uuid[],
  p_food_item_id uuid default null,
  p_is_active boolean default true,
  p_mark_allergens_reviewed boolean default false

)

returns uuid

language plpgsql
security definer

set search_path = ''

as $function$

begin

  return public.admin_save_food_catalog_item_with_keywords_core(
    p_name,
    p_slug,
    p_aliases,
    p_keywords,
    p_allergen_ids,
    p_food_item_id,
    p_is_active,
    p_mark_allergens_reviewed
  );

end;

$function$;


-- =========================================================
-- 5. SUGGESTION MODERATION
-- =========================================================

do $migration$

declare
  v_definition text;
  v_modified text;

begin

  -- Approve as new: do not certify allergen review.

  v_definition := pg_get_functiondef(
    'public.admin_approve_food_catalog_suggestion_as_new(uuid,text,text,jsonb,uuid[],text)'::regprocedure
  );

  v_modified := regexp_replace(

    v_definition,

    $regex$p_allergen_ids,\s+null,\s+true,\s+true\s*\)$regex$,

    'p_allergen_ids, null, true, false)'

  );

  if v_modified = v_definition then
    raise exception 'New suggestion approval anchor unavailable';
  end if;

  execute v_modified;


  -- Approve as existing: invalidate only if an alias
  -- is actually added to the existing food.

  v_definition := pg_get_functiondef(
    'public.admin_approve_food_catalog_suggestion_as_existing_food(uuid,uuid,text)'::regprocedure
  );

  v_modified := regexp_replace(

    v_definition,

    $regex$values\s*\(\s*p_food_item_id,\s*v_suggestion.proposed_name\s*\);$regex$,

    $patch$
    values (
      p_food_item_id,
      v_suggestion.proposed_name
    );

    update public.food_items
    set
      allergen_reviewed_at = null,
      allergen_reviewed_by = null
    where id = p_food_item_id;
    $patch$

  );

  if v_modified = v_definition then
    raise exception 'Existing suggestion approval anchor unavailable';
  end if;

  execute v_modified;

end;

$migration$;


-- Existing food review records are not modified by
-- applying this migration.
-- Existing RPC signatures and grants are preserved.
