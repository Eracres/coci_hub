-- =========================================================
-- CociHub
-- Food catalog suggestions integrity
-- =========================================================


-- =========================================================
-- 1. STRUCTURAL VALIDATION
-- =========================================================

alter table public.food_catalog_suggestions

add constraint food_suggestions_name_structure_check

check (
  proposed_name ~ '[[:alnum:]]'
  and proposed_name !~ '[[:cntrl:]]'
  and normalized_name is not null
  and normalized_name !~ '^[[:space:]]*$'
);


-- =========================================================
-- 2. UNIQUE PENDING SUGGESTIONS
-- =========================================================

create unique index
food_suggestions_pending_term_unique_idx

on public.food_catalog_suggestions (
  normalized_name
)

where status =
  'pending'::public.food_catalog_suggestion_status;


-- =========================================================
-- 3. MODERATION STATE INTEGRITY
--
-- Historical reviewer and food references may become NULL
-- through their existing ON DELETE SET NULL foreign keys.
-- Preserve the historical moderation decision.
-- =========================================================

alter table public.food_catalog_suggestions

add constraint food_suggestions_moderation_state_check

check (

  case status::text

    when 'pending' then

      reviewed_at is null
      and reviewed_by is null
      and review_notes is null
      and resolution_type is null
      and created_food_item_id is null
      and resolved_food_item_id is null

    when 'rejected' then

      reviewed_at is not null
      and review_notes is not null
      and review_notes ~ '[^[:space:]]'
      and resolution_type is null
      and created_food_item_id is null
      and resolved_food_item_id is null

    when 'approved' then

      reviewed_at is not null

      and case resolution_type::text

        when 'existing_food' then

          created_food_item_id is null

        when 'created_food' then

          created_food_item_id is null

          or resolved_food_item_id is null

          or created_food_item_id =
            resolved_food_item_id

        else false

      end

    else false

  end

);


-- =========================================================
-- 4. CONTROLLED SUGGESTION SUBMISSION
-- =========================================================

create or replace function
public.submit_food_catalog_suggestion(

  p_proposed_name text,

  p_notes text default null

)

returns uuid

language plpgsql

security definer

set search_path = ''

as $function$

declare

  v_user_id uuid;

  v_name text;

  v_normalized_name text;

  v_source_mask integer;

  v_suggestion_id uuid;

begin

  v_user_id := auth.uid();

  if v_user_id is null then

    raise exception 'Not authenticated'
      using errcode = '42501';

  end if;


  v_name := nullif(
    btrim(p_proposed_name),
    ''
  );

  if v_name is null then

    raise exception 'Food name is required'
      using errcode = '22023';

  end if;


  if char_length(v_name) > 120 then

    raise exception 'Food name is too long'
      using errcode = '22023';

  end if;


  if v_name !~ '[[:alnum:]]'
    or p_proposed_name ~ '[[:cntrl:]]'
  then

    raise exception 'Invalid food name structure'
      using errcode = '22023';

  end if;


  if char_length(p_notes) > 1000 then

    raise exception 'Suggestion notes are too long'
      using errcode = '22023';

  end if;


  v_normalized_name :=
    public.normalize_food_term(v_name);


  -- Check all catalog term sources using the registry.

  select source_mask

  into v_source_mask

  from cocihub_private.food_term_registry

  where normalized_term = v_normalized_name;


  if found then

    if (v_source_mask & 1) <> 0 then

      raise exception 'Food already exists in catalog'
        using errcode = '23505';

    elsif (v_source_mask & 2) <> 0 then

      raise exception 'Food already exists as catalog alias'
        using errcode = '23505';

    else

      raise exception 'Food already exists as catalog keyword'
        using errcode = '23505';

    end if;

  end if;


  -- The partial unique index prevents concurrent duplicates.

  insert into public.food_catalog_suggestions (

    proposed_by,

    proposed_name,

    notes,

    status

  )

  values (

    v_user_id,

    v_name,

    nullif(btrim(p_notes), ''),

    'pending'::public.food_catalog_suggestion_status

  )

  on conflict (normalized_name)

  where status =
    'pending'::public.food_catalog_suggestion_status

  do nothing

  returning id into v_suggestion_id;


  if v_suggestion_id is null then

    raise exception 'Food suggestion is already pending'
      using errcode = '23505';

  end if;


  return v_suggestion_id;

end;

$function$;


-- =========================================================
-- 5. APPROVAL AS EXISTING FOOD
-- =========================================================

create or replace function
public.admin_approve_food_catalog_suggestion_as_existing_food(

  p_suggestion_id uuid,

  p_food_item_id uuid,

  p_review_notes text

)

returns uuid

language plpgsql

security definer

set search_path = ''

as $function$

declare

  v_admin_id uuid;

  v_suggestion public.food_catalog_suggestions%rowtype;

  v_target_food public.food_items%rowtype;

  v_term_owner uuid;

begin

  v_admin_id := auth.uid();

  if v_admin_id is null
    or public.is_admin() is not true
  then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  select *

  into v_suggestion

  from public.food_catalog_suggestions

  where id = p_suggestion_id

  for update;


  if not found then

    raise exception 'Food catalog suggestion not found'
      using errcode = 'P0002';

  end if;


  if v_suggestion.status::text <> 'pending' then

    raise exception 'Food catalog suggestion is not pending'
      using errcode = '22023';

  end if;


  if char_length(p_review_notes) > 1500 then

    raise exception 'Review notes are too long'
      using errcode = '22023';

  end if;


  select *

  into v_target_food

  from public.food_items

  where id = p_food_item_id

  for update;


  if not found then

    raise exception 'Food item not found'
      using errcode = 'P0002';

  end if;


  if v_target_food.is_active is not true then

    raise exception 'Food item must be active'
      using errcode = '22023';

  end if;


  -- Revalidate term ownership at moderation time.

  select food_item_id

  into v_term_owner

  from cocihub_private.food_term_registry

  where normalized_term =
    v_suggestion.normalized_name;


  if v_term_owner is not null

    and v_term_owner <> p_food_item_id

  then

    raise exception
      'Suggested food name already belongs to another catalog entry'
      using errcode = '23505';

  end if;


  -- Add an alias only when the term is not already known.

  if v_term_owner is null then

    insert into public.food_aliases (
      food_item_id,
      alias
    )

    values (
      p_food_item_id,
      v_suggestion.proposed_name
    );


    update public.food_items

    set

      allergen_reviewed_at = null,

      allergen_reviewed_by = null

    where id = p_food_item_id;

  end if;


  update public.food_items

  set updated_at = now()

  where id = p_food_item_id;


  update public.food_catalog_suggestions

  set

    status =
      'approved'::public.food_catalog_suggestion_status,

    reviewed_by = v_admin_id,

    reviewed_at = now(),

    review_notes =
      nullif(btrim(p_review_notes), ''),

    created_food_item_id = null,

    resolved_food_item_id = p_food_item_id,

    resolution_type =
      'existing_food'::public.food_catalog_suggestion_resolution_type

  where id = p_suggestion_id;


  perform
    public.admin_refresh_all_recipe_automatic_allergens();


  return p_food_item_id;

end;

$function$;


-- =========================================================
-- 6. HARDEN REMAINING MODERATION RPCS
-- =========================================================

do $migration$

declare

  v_signature text;

  v_definition text;

  v_modified text;

begin

  foreach v_signature in array array[

    'public.admin_approve_food_catalog_suggestion_as_new(uuid,text,text,jsonb,uuid[],text)',

    'public.admin_reject_food_catalog_suggestion(uuid,text)'

  ]

  loop

    v_definition := pg_get_functiondef(
      v_signature::regprocedure
    );

    v_modified := replace(

      v_definition,

      'if not public.is_admin() then',

      'if public.is_admin() is not true then'

    );

    if v_modified = v_definition then

      raise exception
        'Unexpected moderation function: %',
        v_signature;

    end if;


    if v_signature like '%admin_reject%' then

      if strpos(
        v_modified,
        'if v_review_notes is null then'
      ) = 0 then

        raise exception
          'Unexpected rejection validation';

      end if;


      v_modified := replace(

        v_modified,

        'if v_review_notes is null then',

        $guard$if v_review_notes is null
          or v_review_notes !~ '[^[:space:]]'
        then$guard$

      );

    end if;


    execute v_modified;

  end loop;

end;

$migration$;


-- =========================================================
-- 7. PRESERVE RPC-ONLY AUTHENTICATED WRITES
-- =========================================================

revoke insert, update, delete, truncate

on public.food_catalog_suggestions

from public, anon, authenticated;


-- Existing SELECT policies remain unchanged.
-- Existing RPC signatures and grants are preserved.
-- Historical moderation decisions are retained.
