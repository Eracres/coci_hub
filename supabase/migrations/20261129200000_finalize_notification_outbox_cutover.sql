-- =========================================================
-- CociHub
-- AUD-142.2.4.5
-- Explicit notification outbox cutover
-- =========================================================


-- =========================================================
-- 1. PRIVATE CUTOVER CONTROL
-- =========================================================

create table cocihub_private.notification_cutover (

  singleton boolean primary key
    default true
    check (singleton),

  activated_at timestamptz,

  legacy_events_excluded bigint not null
    default 0
    check (legacy_events_excluded >= 0)

);

alter table cocihub_private.notification_cutover
owner to postgres;

alter table cocihub_private.notification_cutover
enable row level security;

revoke all
on table cocihub_private.notification_cutover
from public, anon, authenticated, service_role;

insert into cocihub_private.notification_cutover (
  singleton
)
values (true);


-- =========================================================
-- 2. MOVE EXISTING CLAIM IMPLEMENTATION TO PRIVATE SCHEMA
-- =========================================================

alter function public.claim_recipe_notification()
set schema cocihub_private;

alter function
  cocihub_private.claim_recipe_notification()
rename to claim_recipe_notification_unchecked;

revoke all
on function
  cocihub_private.claim_recipe_notification_unchecked()
from public, anon, authenticated, service_role;


-- =========================================================
-- 3. PROTECTED PUBLIC CLAIM ENTRY POINT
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
begin

  -- No notifications may be claimed before cutover.

  if not exists (

    select 1
    from cocihub_private.notification_cutover
      as cutover

    where cutover.singleton = true

      and cutover.activated_at is not null

  ) then

    return;

  end if;


  -- Preserve the validated processing implementation.

  return query

  select claimed.*

  from cocihub_private
    .claim_recipe_notification_unchecked()
    as claimed;

end;
$function$;

alter function public.claim_recipe_notification()
owner to postgres;

revoke all
on function public.claim_recipe_notification()
from public, anon, authenticated, service_role;

grant execute
on function public.claim_recipe_notification()
to service_role;


-- =========================================================
-- 4. EXPLICIT CUTOVER ACTIVATION
--
-- Must only be executed after all legacy senders
-- have been stopped and in-flight requests drained.
-- =========================================================

create function
  cocihub_private.activate_notification_cutover()

returns bigint

language plpgsql
volatile
security invoker
set search_path = ''
as $function$
declare

  v_activated_at timestamptz;

  v_excluded bigint;

begin

  select cutover.activated_at

  into v_activated_at

  from cocihub_private.notification_cutover
    as cutover

  where cutover.singleton = true

  for update;


  if not found then

    raise exception
      'Notification cutover configuration missing'
      using errcode = '55000';

  end if;


  if v_activated_at is not null then

    raise exception
      'Notification cutover already activated'
      using errcode = '55000';

  end if;


  -- Prevent concurrent changes during cutover.

  lock table cocihub_private.notification_outbox
    in exclusive mode;


  -- Unexpected processing history requires investigation.

  if exists (

    select 1

    from cocihub_private.notification_outbox

    where status = 'processing'

      or (

        status = 'pending'

        and (

          attempt_count <> 0

          or delivery_payload_hash is not null

        )

      )

  ) then

    raise exception
      'Unexpected notification processing history'
      using errcode = '55000';

  end if;


  -- Preserve legacy events but exclude them from
  -- automatic delivery. Their previous delivery status
  -- cannot be established reliably.

  update cocihub_private.notification_outbox

  set

    status = 'failed',

    last_error_code =
      'legacy_delivery_unverified'

  where status = 'pending';


  get diagnostics v_excluded = row_count;


  -- Activate processing for subsequent events.

  update cocihub_private.notification_cutover

  set

    activated_at = clock_timestamp(),

    legacy_events_excluded = v_excluded

  where singleton = true;


  return v_excluded;

end;
$function$;

alter function
  cocihub_private.activate_notification_cutover()
owner to postgres;

revoke all
on function
  cocihub_private.activate_notification_cutover()
from public, anon, authenticated, service_role;


-- =========================================================
-- 5. RETIRE LEGACY RECIPIENT CONTEXT
-- =========================================================

revoke all
on function public.get_recipe_notification_context(uuid)
from public, anon, authenticated, service_role;


-- =========================================================
-- 6. DOCUMENTATION
-- =========================================================

comment on table
  cocihub_private.notification_cutover

is
  'Controls explicit activation of notification processing
   after retirement of legacy email delivery.';


comment on function
  cocihub_private.activate_notification_cutover()

is
  'One-time administrative cutover. Preserves historical
   notifications but excludes them from automatic delivery
   because previous delivery cannot be verified.';