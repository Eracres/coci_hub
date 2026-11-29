-- =========================================================
-- CociHub
-- AUD-138
-- Recipe concurrency and transactional locking
-- =========================================================


-- =========================================================
-- 1. INTERNAL RECIPE EDIT LOCK
-- =========================================================

create function public.lock_recipe_for_edit(
  p_recipe_id uuid
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_is_admin boolean;
begin

  v_user_id := auth.uid();

  if v_user_id is null
    or p_recipe_id is null
  then
    return false;
  end if;


  v_is_admin :=
    coalesce(public.is_admin(), false);


  -- Lock the recipe only if the current user
  -- is authorized to edit it.
  --
  -- PostgreSQL rechecks the row condition
  -- after waiting for concurrent updates.

  perform 1

  from public.recipes as recipe

  where recipe.id = p_recipe_id

    and (
      v_is_admin
      or (
        recipe.author_id = v_user_id
        and recipe.status =
          'draft'::public.recipe_status
      )
    )

  for no key update;


  return found;

end;
$function$;


-- =========================================================
-- 2. INTERNAL FUNCTION SECURITY
-- =========================================================

alter function public.lock_recipe_for_edit(uuid)
owner to postgres;

revoke all
on function public.lock_recipe_for_edit(uuid)
from public, anon, authenticated;


comment on function public.lock_recipe_for_edit(uuid)
is
  'Internal authorization and transactional row lock
   for recipe editing operations.';


-- =========================================================
-- 3. HARDEN EXISTING EDITING RPCS
--
-- Preserve existing function bodies, validations,
-- signatures, ownership and execution privileges.
--
-- Replace only the authorization helper.
-- =========================================================

do $migration$
declare
  v_signature text;
  v_oid oid;
  v_definition text;
  v_matches integer;

  v_pattern text :=
    'public\.can_edit_recipe\(\s*p_recipe_id\s*\)';

begin

  perform set_config(
    'search_path',
    '',
    true
  );


  foreach v_signature in array array[

    'public.replace_recipe_allergens(uuid,jsonb)',

    'public.replace_recipe_ingredients(uuid,jsonb)',

    'public.replace_recipe_steps(uuid,jsonb)',

    'public.sync_recipe_automatic_allergens(uuid)',

    'public.update_my_recipe_additional_info(uuid,text,text,text,text,text)',

    'public.update_my_recipe_additional_info(uuid,text,text,text,text,text,text,text,text,text,text,text)',

    'public.update_my_recipe_basic_info(uuid,text,text,text,text)',

    'public.update_my_recipe_image(uuid,text,text)',

    'public.update_my_recipe_preparation_time(uuid,integer)',

    'public.update_my_recipe_servings(uuid,integer)'

  ]
  loop

    v_oid := to_regprocedure(v_signature);

    if v_oid is null then
      raise exception
        'Required function not found: %',
        v_signature;
    end if;


    if not exists (
      select 1
      from pg_proc
      where oid = v_oid
        and prosecdef
        and provolatile = 'v'
        and pg_get_userbyid(proowner) = 'postgres'
    ) then

      raise exception
        'Unexpected function configuration: %',
        v_signature;

    end if;


    v_definition :=
      pg_get_functiondef(v_oid);


    select count(*)
    into v_matches

    from regexp_matches(
      v_definition,
      v_pattern,
      'g'
    );


    if v_matches <> 1 then

      raise exception
        'Unexpected authorization block in %: % matches',
        v_signature,
        v_matches;

    end if;


    v_definition := regexp_replace(
      v_definition,
      v_pattern,
      'public.lock_recipe_for_edit(p_recipe_id)'
    );


    execute v_definition;


    raise notice
      'Recipe edit lock applied: %',
      v_signature;

  end loop;

end;
$migration$;


-- =========================================================
-- 4. HARDEN STATE TRANSITIONS AND INTERNAL VALIDATIONS
--
-- Acquire the recipe lock before checking its
-- current state or calculating dependent information.
-- =========================================================

do $migration$
declare
  v_signature text;
  v_oid oid;
  v_definition text;
  v_matches integer;

  v_pattern text :=
    $regex$(from public\.recipes(?:\s+as recipe)?\s+where (?:recipe\.)?id\s*=\s*p_recipe_id)\s*;$regex$;

begin

  perform set_config(
    'search_path',
    '',
    true
  );


  foreach v_signature in array array[

    'public.update_my_recipe_classification(uuid,uuid,public.recipe_difficulty,uuid[],uuid[])',

    'public.submit_my_recipe_for_review(uuid)',

    'public.approve_recipe_review(uuid)',

    'public.return_recipe_review(uuid,text)',

    'public.set_recipe_status(uuid,text)',

    'public.reopen_my_published_recipe_for_editing(uuid)',

    'public.assert_recipe_is_ready_for_publication(uuid)',

    'public.sync_recipe_elaboration_minutes(uuid)'

  ]
  loop

    v_oid := to_regprocedure(v_signature);

    if v_oid is null then

      raise exception
        'Required function not found: %',
        v_signature;

    end if;


    if not exists (
      select 1
      from pg_proc
      where oid = v_oid
        and prosecdef
        and provolatile = 'v'
        and pg_get_userbyid(proowner) = 'postgres'
    ) then

      raise exception
        'Unexpected function configuration: %',
        v_signature;

    end if;


    v_definition :=
      pg_get_functiondef(v_oid);


    select count(*)
    into v_matches

    from regexp_matches(
      v_definition,
      v_pattern,
      'gi'
    );


    if v_matches <> 1 then

      raise exception
        'Unexpected recipe lookup in %: % matches',
        v_signature,
        v_matches;

    end if;


    v_definition := regexp_replace(

      v_definition,

      v_pattern,

      $replacement$\1
  for no key update;$replacement$,

      'i'

    );


    execute v_definition;


    raise notice
      'Recipe state lock applied: %',
      v_signature;

  end loop;

end;
$migration$;


-- =========================================================
-- END OF AUD-138 MIGRATION
--
-- Existing read-only authorization helpers remain unchanged.
-- Existing delete_recipe row lock remains unchanged.
-- Existing RPC signatures and permissions remain unchanged.
-- =========================================================