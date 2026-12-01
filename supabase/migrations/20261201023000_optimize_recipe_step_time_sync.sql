-- =========================================================
-- CociHub
-- AUD-146
-- Optimize recipe elaboration time synchronization
-- =========================================================


-- =========================================================
-- 1. SAFETY PRECONDITIONS
-- =========================================================

do $migration$
begin

  if not exists (
    select 1
    from pg_trigger
    where tgrelid = 'public.recipe_steps'::regclass
      and tgname =
        'recipe_steps_sync_elaboration_minutes_trigger'
      and tgfoid =
        'public.handle_recipe_steps_elaboration_time_sync()'::regprocedure
      and tgtype = 29
      and tgenabled = 'O'
      and not tgisinternal
  ) then

    raise exception
      'Expected recipe step trigger unavailable';

  end if;

  if to_regprocedure(
    'public.sync_recipe_elaboration_minutes(uuid)'
  ) is null then

    raise exception
      'Recipe time synchronization function unavailable';

  end if;

end;
$migration$;


-- =========================================================
-- 2. STATEMENT-LEVEL SYNCHRONIZATION HANDLER
-- =========================================================

create function
public.handle_recipe_steps_statement_time_sync()

returns trigger

language plpgsql

security definer

set search_path = ''

as $function$

declare

  v_recipe_id uuid;

begin

  -- -------------------------------------------------------
  -- INSERT
  -- -------------------------------------------------------

  if tg_op = 'INSERT' then

    for v_recipe_id in

      select distinct recipe_id

      from new_steps

      where recipe_id is not null

      order by recipe_id

    loop

      perform public.sync_recipe_elaboration_minutes(
        v_recipe_id
      );

    end loop;


  -- -------------------------------------------------------
  -- DELETE
  -- -------------------------------------------------------

  elsif tg_op = 'DELETE' then

    for v_recipe_id in

      select distinct recipe_id

      from old_steps

      where recipe_id is not null

      order by recipe_id

    loop

      perform public.sync_recipe_elaboration_minutes(
        v_recipe_id
      );

    end loop;


  -- -------------------------------------------------------
  -- UPDATE
  --
  -- Include both old and new recipe identifiers.
  -- Each affected recipe is synchronized only once.
  -- -------------------------------------------------------

  elsif tg_op = 'UPDATE' then

    for v_recipe_id in

      select recipe_id
      from old_steps
      where recipe_id is not null

      union

      select recipe_id
      from new_steps
      where recipe_id is not null

      order by recipe_id

    loop

      perform public.sync_recipe_elaboration_minutes(
        v_recipe_id
      );

    end loop;

  else

    raise exception
      'Unsupported recipe step operation';

  end if;

  return null;

end;

$function$;


-- =========================================================
-- 3. INTERNAL FUNCTION SECURITY
-- =========================================================

revoke all on function
public.handle_recipe_steps_statement_time_sync()
from public, anon, authenticated, service_role;


-- =========================================================
-- 4. REMOVE PREVIOUS ROW-LEVEL TRIGGER
-- =========================================================

drop trigger
recipe_steps_sync_elaboration_minutes_trigger
on public.recipe_steps;


-- =========================================================
-- 5. INSERT STATEMENT TRIGGER
-- =========================================================

create trigger
recipe_steps_sync_time_after_insert

after insert

on public.recipe_steps

referencing new table as new_steps

for each statement

execute function
public.handle_recipe_steps_statement_time_sync();


-- =========================================================
-- 6. UPDATE STATEMENT TRIGGER
-- =========================================================

create trigger
recipe_steps_sync_time_after_update

after update

on public.recipe_steps

referencing
  old table as old_steps
  new table as new_steps

for each statement

execute function
public.handle_recipe_steps_statement_time_sync();


-- =========================================================
-- 7. DELETE STATEMENT TRIGGER
-- =========================================================

create trigger
recipe_steps_sync_time_after_delete

after delete

on public.recipe_steps

referencing old table as old_steps

for each statement

execute function
public.handle_recipe_steps_statement_time_sync();


-- =========================================================
-- 8. DOCUMENTATION
-- =========================================================

comment on function
public.handle_recipe_steps_statement_time_sync()

is 'Synchronizes each affected recipe once per SQL statement. AUD-146.';

comment on function
public.handle_recipe_steps_elaboration_time_sync()

is 'Legacy row-level handler replaced by statement-level triggers. AUD-146.';


-- Existing synchronization rules and locking are preserved.
-- Existing recipe editing permissions are unchanged.
-- No data migration is required.
