-- =========================================================
-- CociHub
-- Comment image cleanup processing
-- Phase B: Claims, completion and controlled retries
-- =========================================================

-- =========================================================
-- 1. VERIFY PHASE A
-- =========================================================

do $migration$
begin

  if (
    select count(*)
    from information_schema.columns
    where table_schema = 'cocihub_private'
      and table_name = 'comment_image_cleanup_queue'
  ) <> 11 then
    raise exception 'Unexpected cleanup queue structure';
  end if;

  if not exists (
    select 1
    from pg_class
    where oid =
      'cocihub_private.comment_image_cleanup_queue'::regclass
      and relrowsecurity
  ) then
    raise exception 'Cleanup queue RLS unavailable';
  end if;

  if exists (
    select 1
    from cocihub_private.comment_image_cleanup_queue
    where attempt_count > 5
  ) then
    raise exception 'Unexpected cleanup attempt count';
  end if;

end;
$migration$;


-- =========================================================
-- 2. CLAIM ONE AVAILABLE TASK
-- =========================================================

create function public.claim_comment_image_cleanup()

returns jsonb

language plpgsql

security definer

set search_path = ''

as $function$

declare

  v_now timestamptz := clock_timestamp();

  v_claimed
    cocihub_private.comment_image_cleanup_queue%rowtype;

begin

  -- Recover exhausted tasks in bounded batches.

  with exhausted as (

    select q.path

    from cocihub_private.comment_image_cleanup_queue q

    where q.attempt_count >= 5

      and (

        q.status = 'pending'

        or (

          q.status = 'processing'

          and q.lease_expires_at <= v_now

        )

      )

    order by q.queued_at, q.path

    limit 100

    for update skip locked

  )

  update cocihub_private.comment_image_cleanup_queue q

  set

    status = 'failed',

    lease_token = null,

    lease_expires_at = null,

    last_error_code = 'attempt_limit_reached'

  from exhausted e

  where q.path = e.path;


  -- Claim one available pending or expired task.

  with candidate as (

    select q.path

    from cocihub_private.comment_image_cleanup_queue q

    where q.attempt_count < 5

      and (

        (

          q.status = 'pending'

          and q.next_attempt_at <= v_now

        )

        or

        (

          q.status = 'processing'

          and q.lease_expires_at <= v_now

        )

      )

    order by

      case

        when q.status = 'processing'
          then q.lease_expires_at

        else q.next_attempt_at

      end,

      q.queued_at,

      q.path

    limit 1

    for update skip locked

  )

  update cocihub_private.comment_image_cleanup_queue q

  set

    status = 'processing',

    attempt_count = q.attempt_count + 1,

    lease_token = gen_random_uuid(),

    lease_expires_at =
      clock_timestamp() + interval '5 minutes',

    completed_at = null

  from candidate c

  where q.path = c.path

  returning q.*

  into v_claimed;


  if not found then

    return null;

  end if;


  return jsonb_build_object(

    'path', v_claimed.path,

    'comment_id', v_claimed.comment_id,

    'author_id', v_claimed.author_id,

    'attempt_count', v_claimed.attempt_count,

    'lease_token', v_claimed.lease_token,

    'lease_expires_at', v_claimed.lease_expires_at

  );

end;

$function$;


-- =========================================================
-- 3. COMPLETE CURRENT RESERVATION
-- =========================================================

create function public.complete_comment_image_cleanup(

  p_path text,

  p_lease_token uuid

)

returns void

language plpgsql

security definer

set search_path = ''

as $function$

declare

  v_task
    cocihub_private.comment_image_cleanup_queue%rowtype;

  v_now timestamptz;

begin

  if p_path is null or p_lease_token is null then

    raise exception using

      errcode = '22023',

      message = 'Invalid cleanup parameters';

  end if;


  select q.*

  into v_task

  from cocihub_private.comment_image_cleanup_queue q

  where q.path = p_path

  for update;


  v_now := clock_timestamp();


  if not found

    or v_task.status <> 'processing'

    or v_task.lease_token
      is distinct from p_lease_token

    or v_task.lease_expires_at <= v_now

  then

    raise exception using

      errcode = '55000',

      message = 'Cleanup reservation invalid or expired';

  end if;


  update cocihub_private.comment_image_cleanup_queue

  set

    status = 'completed',

    completed_at = v_now,

    lease_token = null,

    lease_expires_at = null,

    last_error_code = null

  where path = p_path;

end;

$function$;


-- =========================================================
-- 4. FAIL CURRENT RESERVATION
-- =========================================================

create function public.fail_comment_image_cleanup(

  p_path text,

  p_lease_token uuid,

  p_error_code text,

  p_retryable boolean

)

returns text

language plpgsql

security definer

set search_path = ''

as $function$

declare

  v_task
    cocihub_private.comment_image_cleanup_queue%rowtype;

  v_now timestamptz;

  v_delay interval;

  v_status text;

begin

  if p_path is null

    or p_lease_token is null

    or p_error_code is null

    or p_retryable is null

    or p_error_code !~ '^[a-z0-9_]{1,100}$'

  then

    raise exception using

      errcode = '22023',

      message = 'Invalid cleanup failure parameters';

  end if;


  select q.*

  into v_task

  from cocihub_private.comment_image_cleanup_queue q

  where q.path = p_path

  for update;


  v_now := clock_timestamp();


  if not found

    or v_task.status <> 'processing'

    or v_task.lease_token
      is distinct from p_lease_token

    or v_task.lease_expires_at <= v_now

  then

    raise exception using

      errcode = '55000',

      message = 'Cleanup reservation invalid or expired';

  end if;


  if p_retryable and v_task.attempt_count < 5 then

    v_status := 'pending';

    v_delay := case v_task.attempt_count

      when 1 then interval '1 minute'

      when 2 then interval '5 minutes'

      when 3 then interval '15 minutes'

      when 4 then interval '60 minutes'

    end;

  else

    v_status := 'failed';

    v_delay := interval '0 seconds';

  end if;


  update cocihub_private.comment_image_cleanup_queue

  set

    status = v_status,

    next_attempt_at = v_now + v_delay,

    lease_token = null,

    lease_expires_at = null,

    last_error_code = p_error_code,

    completed_at = null

  where path = p_path;


  return v_status;

end;

$function$;


-- =========================================================
-- 5. RESTRICT PROCESSING FUNCTIONS
-- =========================================================

alter function public.claim_comment_image_cleanup()
  owner to postgres;

alter function public.complete_comment_image_cleanup(
  text, uuid
) owner to postgres;

alter function public.fail_comment_image_cleanup(
  text, uuid, text, boolean
) owner to postgres;


revoke all on function
  public.claim_comment_image_cleanup()
from public, anon, authenticated,
     service_role, cocihub_image_reader;


revoke all on function
  public.complete_comment_image_cleanup(text, uuid)
from public, anon, authenticated,
     service_role, cocihub_image_reader;


revoke all on function
  public.fail_comment_image_cleanup(
    text, uuid, text, boolean
  )
from public, anon, authenticated,
     service_role, cocihub_image_reader;


-- =========================================================
-- 6. DOCUMENT PROCESSING CONTRACT
-- =========================================================

comment on function public.claim_comment_image_cleanup()

is 'Claims one cleanup task using an exclusive expiring
    reservation. Owner-only until worker authorization.';


comment on function public.complete_comment_image_cleanup(
  text, uuid
)

is 'Records successful cleanup using the current valid token.
    External deletion verification must precede invocation.';


comment on function public.fail_comment_image_cleanup(
  text, uuid, text, boolean
)

is 'Records a sanitized failure and schedules bounded retries.
    Requires the current unexpired reservation token.';


-- No worker identity is created.
-- No Storage permissions are granted.
-- No physical cleanup is performed.
-- Phase C security protections remain mandatory.
