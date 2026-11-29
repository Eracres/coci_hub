-- =========================================================
-- CociHub
-- AUD-142.2.4.3
-- Notification payload idempotency
-- =========================================================


-- =========================================================
-- 1. DELIVERY PAYLOAD FINGERPRINT
-- =========================================================

alter table cocihub_private.notification_outbox

  add column delivery_payload_hash text;


alter table cocihub_private.notification_outbox

  add constraint notification_outbox_payload_hash_check

    check (

      delivery_payload_hash is null

      or delivery_payload_hash ~ '^[a-f0-9]{64}$'

    );


-- =========================================================
-- 2. REGISTER OR VERIFY DELIVERY PAYLOAD
-- =========================================================

create function public.prepare_notification_payload(

  p_notification_id uuid,

  p_lease_token uuid,

  p_payload_hash text

)

returns boolean

language plpgsql
volatile
security definer
set search_path = ''

as $function$
declare

  v_existing_hash text;

  v_lease_expires_at timestamptz;

begin

  -- VALIDATE PAYLOAD FINGERPRINT

  if p_payload_hash is null

    or p_payload_hash !~ '^[a-f0-9]{64}$'

  then

    raise exception
      'Invalid notification payload fingerprint'
      using errcode = '22023';

  end if;


  -- LOAD AND LOCK CURRENT RESERVATION

  select

    notification.delivery_payload_hash,

    notification.lease_expires_at

  into

    v_existing_hash,

    v_lease_expires_at

  from cocihub_private.notification_outbox
    as notification

  where notification.id =
    p_notification_id

    and notification.status =
      'processing'

    and notification.lease_token =
      p_lease_token

  for update;


  if not found then

    raise exception
      'Notification reservation is invalid or expired'
      using errcode = '55000';

  end if;


  -- VERIFY EXPIRATION AFTER ACQUIRING ROW LOCK

  if v_lease_expires_at <= clock_timestamp() then

    raise exception
      'Notification reservation is invalid or expired'
      using errcode = '55000';

  end if;


  -- FIRST DELIVERY ATTEMPT

  if v_existing_hash is null then

    update cocihub_private.notification_outbox

    set delivery_payload_hash =
      p_payload_hash

    where id =
      p_notification_id;


    return true;

  end if;


  -- SUBSEQUENT ATTEMPTS
  --
  -- Never replace the original fingerprint.

  return v_existing_hash = p_payload_hash;

end;
$function$;


-- =========================================================
-- 3. OWNERSHIP AND PERMISSIONS
-- =========================================================

alter function
  public.prepare_notification_payload(
    uuid, uuid, text
  )
owner to postgres;


revoke all

on function
  public.prepare_notification_payload(
    uuid, uuid, text
  )

from public, anon, authenticated, service_role;


grant execute

on function
  public.prepare_notification_payload(
    uuid, uuid, text
  )

to service_role;


-- =========================================================
-- 4. DOCUMENTATION
-- =========================================================

comment on column
  cocihub_private.notification_outbox.delivery_payload_hash

is
  'SHA-256 fingerprint of the original provider request.
   Subsequent delivery attempts must use the same payload.';


comment on function
  public.prepare_notification_payload(
    uuid, uuid, text
  )

is
  'Registers the original delivery payload fingerprint
   or verifies that a subsequent attempt uses the same
   payload. Requires a valid processing reservation.';