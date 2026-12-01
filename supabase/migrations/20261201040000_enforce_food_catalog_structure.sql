-- =========================================================
-- CociHub
-- AUD-096
-- Enforce food catalog structural integrity
-- =========================================================


-- =========================================================
-- 1. CANONICAL FOOD STRUCTURE
-- =========================================================

alter table public.food_items

  add constraint food_items_name_structure_check
  check (
    name ~ '[[:alnum:]]'
    and name !~ '[[:cntrl:]]'
    and normalized_name is not null
    and normalized_name !~ '^[[:space:]]*$'
  ),

  add constraint food_items_slug_format_check
  check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),

  add constraint food_items_review_metadata_check
  check (
    (allergen_reviewed_at is null)
    =
    (allergen_reviewed_by is null)
  );


-- =========================================================
-- 2. ALIAS STRUCTURE
-- =========================================================

alter table public.food_aliases

  add constraint food_aliases_structure_check
  check (
    alias ~ '[[:alnum:]]'
    and alias !~ '[[:cntrl:]]'
    and normalized_alias is not null
    and normalized_alias !~ '^[[:space:]]*$'
  );


-- =========================================================
-- 3. KEYWORD STRUCTURE
-- =========================================================

alter table public.food_keywords

  add constraint food_keywords_structure_check
  check (
    keyword ~ '[[:alnum:]]'
    and keyword !~ '[[:cntrl:]]'
    and normalized_keyword is not null
    and normalized_keyword !~ '^[[:space:]]*$'
  );


-- =========================================================
-- 4. REVIEWER REMOVAL
--
-- Preserve ON DELETE SET NULL foreign key semantics.
-- A removed reviewer invalidates the existing review.
-- =========================================================

create function
public.handle_food_reviewer_removal()

returns trigger

language plpgsql

security invoker

set search_path = ''

as $function$

begin

  if old.allergen_reviewed_by is not null
    and new.allergen_reviewed_by is null
  then

    new.allergen_reviewed_at := null;

  end if;

  return new;

end;

$function$;


revoke all on function
public.handle_food_reviewer_removal()
from public, anon, authenticated, service_role;


create trigger food_items_clear_removed_reviewer

before update of allergen_reviewed_by

on public.food_items

for each row

execute function
public.handle_food_reviewer_removal();


-- =========================================================
-- 5. RPC PAYLOAD COLLECTION LIMITS
--
-- Preserve all existing validation and authorization.
-- Apply limits before processing collections.
-- =========================================================

do $migration$

declare

  v_signature text;

  v_definition text;
  v_modified text;

  v_guard text;

begin

  foreach v_signature in array array[

    'public.admin_save_food_catalog_item(text,text,jsonb,uuid[],uuid,boolean,boolean)',

    'public.admin_save_food_catalog_item_with_keywords_core(text,text,jsonb,jsonb,uuid[],uuid,boolean,boolean)'

  ]

  loop

    v_definition := pg_get_functiondef(
      v_signature::regprocedure
    );

    v_guard := $guard$

      if jsonb_typeof(p_aliases) = 'array' then

        if jsonb_array_length(p_aliases) > 100 then

          raise exception 'Too many food aliases'
            using errcode = '22023';

        end if;

      end if;


      if cardinality(p_allergen_ids) > 64 then

        raise exception 'Too many food allergen identifiers'
          using errcode = '22023';

      end if;

    $guard$;


    if v_signature like '%with_keywords_core%' then

      v_guard := v_guard || $guard$

        if jsonb_typeof(p_keywords) = 'array' then

          if jsonb_array_length(p_keywords) > 100 then

            raise exception 'Too many food keywords'
              using errcode = '22023';

          end if;

        end if;

      $guard$;

    end if;


    -- Verify the expected anchor after authorization.

    if (
      select count(*)

      from regexp_matches(
        v_definition,
        'v_name\s*:=',
        'g'
      )

    ) <> 1 then

      raise exception
        'Unexpected food validation anchor: %',
        v_signature;

    end if;


    v_modified := replace(
      v_definition,
      'v_name :=',
      v_guard || E'\n  v_name :='
    );

    if v_modified = v_definition then

      raise exception
        'Catalog function was not modified: %',
        v_signature;

    end if;

    execute v_modified;

  end loop;

end;

$migration$;


comment on function
public.handle_food_reviewer_removal()

is 'Invalidates food allergen review when its reviewer is removed. AUD-096.';


-- Existing catalog records are preserved.
-- Existing RPC signatures and grants are preserved.
-- Existing varchar limits and unique indexes remain active.
