-- =========================================================
-- CociHub
-- AUD-096
-- Enforce cross-table food term ownership
-- =========================================================


-- =========================================================
-- 1. LOCK CATALOG DURING INITIALIZATION
-- =========================================================

set local lock_timeout = '5s';

lock table

  public.food_items,
  public.food_aliases,
  public.food_keywords

in share row exclusive mode;


-- =========================================================
-- 2. PRIVATE TERM REGISTRY
--
-- Source mask:
--   1 = canonical name
--   2 = alias
--   4 = keyword
--
-- Multiple sources may share a term only when they
-- belong to the same food.
-- =========================================================

create table cocihub_private.food_term_registry (

  normalized_term text primary key,

  food_item_id uuid not null,

  source_mask integer not null,

  constraint food_term_registry_source_mask_check
    check (source_mask between 1 and 7)

);


revoke all on table
cocihub_private.food_term_registry

from public, anon, authenticated, service_role;


alter table
cocihub_private.food_term_registry

enable row level security;


-- =========================================================
-- 3. INITIALIZE REGISTRY FROM EXISTING CATALOG
--
-- A cross-food collision aborts the migration through
-- the registry primary key.
-- =========================================================

insert into cocihub_private.food_term_registry (
  normalized_term,
  food_item_id,
  source_mask
)

select

  terms.normalized_term,

  terms.food_item_id,

  bit_or(terms.source_bit)

from (

  select
    normalized_name as normalized_term,
    id as food_item_id,
    1 as source_bit

  from public.food_items

  union all

  select
    normalized_alias,
    food_item_id,
    2

  from public.food_aliases

  union all

  select
    normalized_keyword,
    food_item_id,
    4

  from public.food_keywords

) terms

group by
  terms.normalized_term,
  terms.food_item_id;


-- =========================================================
-- 4. INTERNAL SYNCHRONIZATION TRIGGER
-- =========================================================

create function
cocihub_private.sync_food_term_registry()

returns trigger

language plpgsql
security definer

set search_path = ''

as $function$

declare

  v_source_bit integer;

  v_old_term text;
  v_new_term text;

  v_old_food uuid;
  v_new_food uuid;

  v_existing_food uuid;
  v_existing_mask integer;

begin

  -- Prevent bypassing row-level registry maintenance.

  if tg_op = 'TRUNCATE' then

    raise exception
      'Catalog truncation requires controlled maintenance'
      using errcode = '0A000';

  end if;


  -- Identify the originating table.

  case tg_table_name

    when 'food_items' then

      v_source_bit := 1;

      if tg_op <> 'INSERT' then
        v_old_term := old.normalized_name;
        v_old_food := old.id;
      end if;

      if tg_op <> 'DELETE' then
        v_new_term := new.normalized_name;
        v_new_food := new.id;
      end if;


    when 'food_aliases' then

      v_source_bit := 2;

      if tg_op <> 'INSERT' then
        v_old_term := old.normalized_alias;
        v_old_food := old.food_item_id;
      end if;

      if tg_op <> 'DELETE' then
        v_new_term := new.normalized_alias;
        v_new_food := new.food_item_id;
      end if;


    when 'food_keywords' then

      v_source_bit := 4;

      if tg_op <> 'INSERT' then
        v_old_term := old.normalized_keyword;
        v_old_food := old.food_item_id;
      end if;

      if tg_op <> 'DELETE' then
        v_new_term := new.normalized_keyword;
        v_new_food := new.food_item_id;
      end if;


    else

      raise exception 'Unsupported catalog table';

  end case;


  -- Ignore updates unrelated to term ownership.

  if tg_op = 'UPDATE'

    and v_old_term is not distinct from v_new_term

    and v_old_food is not distinct from v_new_food

  then

    return null;

  end if;


  -- =======================================================
  -- RELEASE PREVIOUS TERM OWNERSHIP
  -- =======================================================

  if tg_op in ('UPDATE', 'DELETE') then

    select
      food_item_id,
      source_mask

    into
      v_existing_food,
      v_existing_mask

    from cocihub_private.food_term_registry

    where normalized_term = v_old_term

    for update;


    if not found

      or v_existing_food is distinct from v_old_food

      or (v_existing_mask & v_source_bit) = 0

    then

      raise exception
        'Food term registry inconsistency';

    end if;


    if v_existing_mask = v_source_bit then

      delete from
        cocihub_private.food_term_registry

      where normalized_term = v_old_term;

    else

      update cocihub_private.food_term_registry

      set source_mask =
        v_existing_mask & ~v_source_bit

      where normalized_term = v_old_term;

    end if;

  end if;


  -- =======================================================
  -- RESERVE NEW TERM OWNERSHIP
  --
  -- The unique index arbitrates concurrent claims.
  -- =======================================================

  if tg_op in ('INSERT', 'UPDATE') then

    insert into
      cocihub_private.food_term_registry as registry (

        normalized_term,
        food_item_id,
        source_mask

      )

    values (
      v_new_term,
      v_new_food,
      v_source_bit
    )

    on conflict (normalized_term)

    do update

    set source_mask =
      registry.source_mask | excluded.source_mask

    where registry.food_item_id =
      excluded.food_item_id

      and (
        registry.source_mask & excluded.source_mask
      ) = 0;


    if not found then

      raise exception
        'Food term already belongs to another catalog entry'
        using errcode = '23505';

    end if;

  end if;

  return null;

end;

$function$;


revoke all on function
cocihub_private.sync_food_term_registry()

from public, anon, authenticated, service_role;


-- =========================================================
-- 5. INSTALL REGISTRY TRIGGERS
-- =========================================================

create trigger food_items_sync_term_registry

after insert or update or delete
on public.food_items

for each row

execute function
cocihub_private.sync_food_term_registry();


create trigger food_aliases_sync_term_registry

after insert or update or delete
on public.food_aliases

for each row

execute function
cocihub_private.sync_food_term_registry();


create trigger food_keywords_sync_term_registry

after insert or update or delete
on public.food_keywords

for each row

execute function
cocihub_private.sync_food_term_registry();


-- =========================================================
-- 6. PREVENT UNCONTROLLED TRUNCATION
-- =========================================================

create trigger food_items_guard_truncate

before truncate on public.food_items

for each statement

execute function
cocihub_private.sync_food_term_registry();


create trigger food_aliases_guard_truncate

before truncate on public.food_aliases

for each statement

execute function
cocihub_private.sync_food_term_registry();


create trigger food_keywords_guard_truncate

before truncate on public.food_keywords

for each statement

execute function
cocihub_private.sync_food_term_registry();


comment on table
cocihub_private.food_term_registry

is 'Internal unique ownership registry for normalized food terms. AUD-096.';


-- Existing catalog records remain unchanged.
-- No public RPC signatures are modified.
-- Same-food canonical and keyword compatibility is preserved.
