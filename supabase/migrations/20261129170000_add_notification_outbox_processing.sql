-- =========================================================
-- CociHub
-- AUD-142.2.3
-- Notification processing, leases and retries
-- =========================================================


-- =========================================================
-- 1. PROCESSING METADATA
-- =========================================================

alter table cocihub_private.notification_outbox

  add column lease_token uuid,

  add column lease_expires_at timestamptz,

  add column first_attempt_at timestamptz,

  add column last_error_code text,

  add column provider_message_id text;


alter table cocihub_private.notification_outbox

  add constraint notification_outbox_lease_check
    check (
      (
        status = 'processing'
        and lease_token is not null
        and lease_expires_at is not null
      )
      or
      (
        status <> 'processing'
        and lease_token is null
        and lease_expires_at is null
      )
    ),

  add constraint notification_outbox_max_attempts_check
    check (
      attempt_count between 0 and 5
    ),

  add constraint notification_outbox_first_attempt_check
    check (
      (
        attempt_count = 0
        and first_attempt_at is null
      )
      or
      (
        attempt_count > 0
        and first_attempt_at is not null
      )
    ),

  add constraint notification_outbox_provider_message_check
    check (
      (
        status = 'sent'
        and provider_message_id is not null
      )
      or
      (
        status <> 'sent'
        and provider_message_id is null
      )
    );


create index notification_outbox_expired_lease_idx

on cocihub_private.notification_outbox (
  lease_expires_at
)

where status = 'processing';


-- =========================================================
-- 2. CLAIM NEXT AVAILABLE NOTIFICATION
-- =========================================================

create function public.claim_recipe_notification()

returns table (

  notification_id uuid,

  event_type text,

  recipe_id uuid,

  author_id uuid,

  recipe_title text,

  recipe_slug text,

  submission_type text,

  review_notes text,

  attempt_count integer,

  lease_token uuid,

  lease_expires_at timestamptz

)

language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare

  v_now timestamptz :=
    clock_timestamp();

begin

  -- =======================================================
  -- MARK EXHAUSTED NOTIFICATIONS AS FAILED
  --
  -- Includes abandoned reservations with no attempts left
  -- and notifications outside the automatic retry window.
  -- =======================================================

  with exhausted as (

    select notification.id

    from cocihub_private.notification_outbox
      as notification

    where (

      notification.status = 'pending'

      or (

        notification.status = 'processing'

        and notification.lease_expires_at <= v_now

      )

    )

    and (

      notification.attempt_count >= 5

      or (

        notification.first_attempt_at is not null

        and notification.first_attempt_at
          + interval '12 hours'
          <= v_now + interval '2 minutes'

      )

    )

    order by notification.created_at

    limit 50

    for update skip locked

  )

  update cocihub_private.notification_outbox
    as notification

  set

    status = 'failed',

    lease_token = null,

    lease_expires_at = null,

    last_error_code = case

      when notification.attempt_count >= 5

        then 'max_attempts_exhausted'

      else 'retry_window_expired'

    end

  from exhausted

  where notification.id = exhausted.id;


  -- =======================================================
  -- CLAIM ONE AVAILABLE NOTIFICATION
  -- =======================================================

  return query

  with candidate as (

    select notification.id

    from cocihub_private.notification_outbox
      as notification

    where (

      (
        notification.status = 'pending'
        and notification.available_at <= v_now
      )

      or

      (
        notification.status = 'processing'
        and notification.lease_expires_at <= v_now
      )

    )

    and notification.attempt_count < 5

    and (

      notification.first_attempt_at is null

      or notification.first_attempt_at
        + interval '12 hours'
        > v_now + interval '2 minutes'

    )

    order by
      notification.available_at,
      notification.created_at,
      notification.id

    limit 1

    for update skip locked

  ),

  claimed as (

    update cocihub_private.notification_outbox
      as notification

    set

      status = 'processing',

      attempt_count =
        notification.attempt_count + 1,

      first_attempt_at = coalesce(
        notification.first_attempt_at,
        v_now
      ),

      lease_token = gen_random_uuid(),

      lease_expires_at =
        v_now + interval '2 minutes'

    from candidate

    where notification.id = candidate.id

    returning notification.*

  )

  select

    claimed.id,

    claimed.event_type,

    claimed.recipe_id,

    claimed.author_id,

    claimed.recipe_title,

    claimed.recipe_slug,

    claimed.submission_type,

    claimed.review_notes,

    claimed.attempt_count,

    claimed.lease_token,

    claimed.lease_expires_at

  from claimed;

end;
$function$;


-- =========================================================
-- 3. COMPLETE NOTIFICATION
-- =========================================================

create function public.complete_recipe_notification(

  p_notification_id uuid,

  p_lease_token uuid,

  p_provider_message_id text

)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare

  v_message_id text;

begin

  -- VALIDATE PROVIDER MESSAGE IDENTIFIER

  v_message_id := nullif(
    btrim(p_provider_message_id),
    ''
  );

  if v_message_id is null
    or char_length(v_message_id) > 200
    or v_message_id ~ '[[:cntrl:]]'
  then

    raise exception
      'Invalid provider message identifier'
      using errcode = '22023';

  end if;


  -- COMPLETE ONLY THE CURRENT VALID RESERVATION

  update cocihub_private.notification_outbox
    as notification

  set

    status = 'sent',

    sent_at = clock_timestamp(),

    provider_message_id = v_message_id,

    lease_token = null,

    lease_expires_at = null,

    last_error_code = null

  where notification.id = p_notification_id

    and notification.status = 'processing'

    and notification.lease_token = p_lease_token

    and notification.lease_expires_at
      > clock_timestamp();


  if not found then

    raise exception
      'Notification reservation is invalid or expired'
      using errcode = '55000';

  end if;

end;
$function$;


-- =========================================================
-- 4. FAIL NOTIFICATION AND SCHEDULE RETRY
-- =========================================================

create function public.fail_recipe_notification(

  p_notification_id uuid,

  p_lease_token uuid,

  p_error_code text,

  p_retryable boolean

)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare

  v_attempt_count integer;

  v_first_attempt_at timestamptz;

  v_lease_expires_at timestamptz;

  v_delay interval;

  v_next_attempt_at timestamptz;

  v_now timestamptz;

  v_retry_allowed boolean;

begin

  -- VALIDATE FAILURE PARAMETERS
  --
  -- Store a controlled error code, not raw provider
  -- responses containing potentially sensitive data.

  if p_error_code is null

    or p_error_code !~ '^[a-zA-Z0-9_.-]{1,80}$'

    or p_retryable is null

  then

    raise exception
      'Invalid notification failure parameters'
      using errcode = '22023';

  end if;


  -- LOAD AND LOCK CURRENT RESERVATION

  select

    notification.attempt_count,

    notification.first_attempt_at,

    notification.lease_expires_at

  into

    v_attempt_count,

    v_first_attempt_at,

    v_lease_expires_at

  from cocihub_private.notification_outbox
    as notification

  where notification.id = p_notification_id

    and notification.status = 'processing'

    and notification.lease_token = p_lease_token

  for update;


  if not found then

    raise exception
      'Notification reservation is invalid or expired'
      using errcode = '55000';

  end if;


  v_now := clock_timestamp();


  if v_lease_expires_at <= v_now then

    raise exception
      'Notification reservation is invalid or expired'
      using errcode = '55000';

  end if;


  -- CALCULATE PROGRESSIVE BACKOFF

  v_delay := case v_attempt_count

    when 1 then interval '1 minute'

    when 2 then interval '5 minutes'

    when 3 then interval '15 minutes'

    when 4 then interval '60 minutes'

    else interval '0 seconds'

  end;


  v_next_attempt_at :=
    v_now + v_delay;


  -- VERIFY THAT ANOTHER RETRY IS ALLOWED

  v_retry_allowed :=

    p_retryable

    and v_attempt_count < 5

    and (

      v_next_attempt_at + interval '2 minutes'

      < v_first_attempt_at + interval '12 hours'

    );


  -- RETURN TO THE QUEUE OR MARK AS FAILED

  update cocihub_private.notification_outbox

  set

    status = case

      when v_retry_allowed then 'pending'

      else 'failed'

    end,

    available_at = case

      when v_retry_allowed then v_next_attempt_at

      else v_now

    end,

    last_error_code = p_error_code,

    lease_token = null,

    lease_expires_at = null

  where id = p_notification_id;

end;
$function$;


-- =========================================================
-- 5. FUNCTION OWNERSHIP
-- =========================================================

alter function public.claim_recipe_notification()
owner to postgres;

alter function public.complete_recipe_notification(
  uuid, uuid, text
)
owner to postgres;

alter function public.fail_recipe_notification(
  uuid, uuid, text, boolean
)
owner to postgres;


-- =========================================================
-- 6. EXECUTION PERMISSIONS
--
-- Exclusively available to the trusted backend processor.
-- =========================================================

revoke all
on function public.claim_recipe_notification()
from public, anon, authenticated, service_role;

revoke all
on function public.complete_recipe_notification(
  uuid, uuid, text
)
from public, anon, authenticated, service_role;

revoke all
on function public.fail_recipe_notification(
  uuid, uuid, text, boolean
)
from public, anon, authenticated, service_role;


grant execute
on function public.claim_recipe_notification()
to service_role;

grant execute
on function public.complete_recipe_notification(
  uuid, uuid, text
)
to service_role;

grant execute
on function public.fail_recipe_notification(
  uuid, uuid, text, boolean
)
to service_role;


-- =========================================================
-- 7. DOCUMENTATION
-- =========================================================

comment on function public.claim_recipe_notification()
is
  'Claims one notification using an exclusive expiring
   reservation and recovers abandoned processing jobs.';


comment on function public.complete_recipe_notification(
  uuid, uuid, text
)
is
  'Marks a notification as accepted by the email provider,
   requiring the current unexpired reservation token.';


comment on function public.fail_recipe_notification(
  uuid, uuid, text, boolean
)
is
  'Records notification failures and schedules bounded
   retries using progressive backoff.';