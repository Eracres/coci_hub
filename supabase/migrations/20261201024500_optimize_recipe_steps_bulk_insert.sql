-- =========================================================
-- CociHub
-- AUD-146.3
-- Optimize recipe steps bulk insertion
-- =========================================================

create or replace function public.replace_recipe_steps(
  p_recipe_id uuid,
  p_steps jsonb
)

returns void

language plpgsql

security definer

set search_path = ''

as $function$

declare

  v_steps jsonb;

  step_item jsonb;

  step_title text;
  step_instructions text;
  step_tip text;

  step_duration_text text;

begin

  -- =======================================================
  -- AUTHORIZATION
  -- =======================================================

  if public.lock_recipe_for_edit(p_recipe_id)
    is not true
  then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  -- =======================================================
  -- RECIPE EXISTS
  -- =======================================================

  perform 1

  from public.recipes

  where id = p_recipe_id;

  if not found then

    raise exception 'Recipe not found'
      using errcode = 'P0002';

  end if;


  -- =======================================================
  -- NORMALIZE STEPS CONTAINER
  -- =======================================================

  v_steps := coalesce(
    p_steps,
    '[]'::jsonb
  );

  if jsonb_typeof(v_steps) <> 'array' then

    raise exception 'Recipe steps must be a JSON array'
      using errcode = '22023';

  end if;


  -- =======================================================
  -- VALIDATE ALL STEPS BEFORE MODIFYING DATA
  -- =======================================================

  for step_item in

    select item.value

    from jsonb_array_elements(v_steps)
      as item(value)

  loop

    if jsonb_typeof(step_item) <> 'object' then

      raise exception 'Each recipe step must be a JSON object'
        using errcode = '22023';

    end if;


    -- Normalize optional text fields.

    step_title := nullif(
      btrim(coalesce(step_item ->> 'title', '')),
      ''
    );

    step_instructions := btrim(
      coalesce(step_item ->> 'instructions', '')
    );

    step_tip := nullif(
      btrim(coalesce(step_item ->> 'tip', '')),
      ''
    );


    -- Validate title.

    if step_title is not null
      and char_length(step_title) > 120
    then

      raise exception
        'Recipe step title cannot exceed 120 characters';

    end if;


    -- Validate instructions.

    if char_length(step_instructions) < 10
      or char_length(step_instructions) > 2500
    then

      raise exception
        'Recipe step instructions must contain between 10 and 2500 characters';

    end if;


    -- Validate tip.

    if step_tip is not null
      and char_length(step_tip) > 800
    then

      raise exception
        'Recipe step tip cannot exceed 800 characters';

    end if;


    -- Validate duration.

    step_duration_text := nullif(
      btrim(step_item ->> 'durationMinutes'),
      ''
    );

    if step_duration_text is not null then

      if step_duration_text !~ '^[0-9]+$' then

        raise exception
          'Recipe step duration must be a non-negative integer';

      end if;

      -- Preserve integer range validation.

      perform step_duration_text::integer;

    end if;

  end loop;


  -- =======================================================
  -- REMOVE PREVIOUS STEPS
  --
  -- One statement-level synchronization.
  -- =======================================================

  delete from public.recipe_steps

  where recipe_id = p_recipe_id;


  -- =======================================================
  -- BULK INSERT
  --
  -- One statement-level synchronization.
  -- =======================================================

  insert into public.recipe_steps (
    recipe_id,
    title,
    instructions,
    duration_minutes,
    tip,
    position
  )

  select

    p_recipe_id,

    nullif(
      btrim(coalesce(item.value ->> 'title', '')),
      ''
    ),

    btrim(
      coalesce(item.value ->> 'instructions', '')
    ),

    nullif(
      btrim(item.value ->> 'durationMinutes'),
      ''
    )::integer,

    nullif(
      btrim(coalesce(item.value ->> 'tip', '')),
      ''
    ),

    (item.ordinality - 1)::integer

  from jsonb_array_elements(v_steps)

  with ordinality
    as item(value, ordinality);

end;

$function$;


comment on function
public.replace_recipe_steps(uuid, jsonb)

is 'Validates all steps before replacing them using bulk insertion. AUD-146.';


-- Existing function permissions are preserved.
-- Existing recipe editing lock is preserved.
-- Existing duration calculation rules are preserved.
