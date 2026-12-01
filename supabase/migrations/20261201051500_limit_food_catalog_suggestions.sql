-- =========================================================
-- CociHub
-- Food catalog suggestion rate limiting
-- =========================================================


-- =========================================================
-- 1. PRIVATE PER-USER QUOTA
-- =========================================================

create table cocihub_private.food_suggestion_quota (

  user_id uuid primary key

    references public.profiles(id)
    on delete cascade,

  window_started_at timestamptz not null,

  accepted_count smallint not null,

  constraint food_suggestion_quota_count_check

    check (
      accepted_count between 1 and 10
    )

);


alter table
cocihub_private.food_suggestion_quota

enable row level security;


revoke all on table
cocihub_private.food_suggestion_quota

from public, anon, authenticated, service_role;


-- =========================================================
-- 2. ATOMIC QUOTA ENFORCEMENT
--
-- Quota is consumed only after a valid suggestion has
-- been inserted. A quota failure rolls back that insert.
--
-- Concurrent requests serialize through the primary key.
-- =========================================================

do $migration$

declare

  v_definition text;
  v_modified text;

  v_guard text := $guard$

    declare

      v_now timestamptz := clock_timestamp();

    begin

      insert into
        cocihub_private.food_suggestion_quota as quota (

          user_id,
          window_started_at,
          accepted_count

        )

      values (

        v_user_id,
        v_now,
        1

      )

      on conflict (user_id)

      do update

      set

        window_started_at =

          case

            when excluded.window_started_at >=
              quota.window_started_at + interval '24 hours'

            then excluded.window_started_at

            else quota.window_started_at

          end,

        accepted_count =

          case

            when excluded.window_started_at >=
              quota.window_started_at + interval '24 hours'

            then 1

            else quota.accepted_count + 1

          end

      where

        quota.accepted_count < 10

        or excluded.window_started_at >=
          quota.window_started_at + interval '24 hours';


      if not found then

        raise exception
          'Food suggestion rate limit exceeded'
          using errcode = 'PT429';

      end if;

    end;

  $guard$;

begin

  v_definition := pg_get_functiondef(
    'public.submit_food_catalog_suggestion(text,text)'::regprocedure
  );


  if strpos(
    v_definition,
    'cocihub_private.food_term_registry'
  ) = 0

    or strpos(
      v_definition,
      'on conflict (normalized_name)'
    ) = 0

  then

    raise exception
      'Previous suggestion protection unavailable';

  end if;


  if (

    select count(*)

    from regexp_matches(
      v_definition,
      'return v_suggestion_id;',
      'g'
    )

  ) <> 1 then

    raise exception
      'Unexpected suggestion function definition';

  end if;


  v_modified := replace(

    v_definition,

    'return v_suggestion_id;',

    v_guard || E'\n  return v_suggestion_id;'

  );


  execute v_modified;

end;

$migration$;


comment on table
cocihub_private.food_suggestion_quota

is 'Private atomic quota of ten accepted food suggestions per user per 24-hour window.';


-- Existing RPC signatures and permissions are preserved.
-- Invalid and duplicate submissions do not consume quota.
-- Rate-limited submissions are rolled back atomically.
-- No scheduled cleanup job is required.
