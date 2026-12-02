-- =========================================================
-- CociHub
-- Extend community image cleanup queue
--
-- Phase A: Persistent processing infrastructure
-- =========================================================

-- =========================================================
-- 1. VERIFY EXISTING INFRASTRUCTURE
-- =========================================================

do $migration$
begin

  if to_regclass(
    'cocihub_private.comment_image_cleanup_queue'
  ) is null then

    raise exception 'Cleanup queue unavailable';

  end if;

  if (
    select count(*)
    from information_schema.columns
    where table_schema = 'cocihub_private'
      and table_name = 'comment_image_cleanup_queue'
  ) <> 4 then

    raise exception 'Unexpected cleanup queue structure';

  end if;

  if (
    select count(*)
    from information_schema.columns
    where table_schema = 'cocihub_private'
      and table_name = 'comment_image_cleanup_queue'
      and is_nullable = 'NO'
      and (
        (column_name = 'path'
          and data_type = 'text')
        or
        (column_name = 'comment_id'
          and data_type = 'uuid')
        or
        (column_name = 'author_id'
          and data_type = 'uuid')
        or
        (column_name = 'queued_at'
          and data_type = 'timestamp with time zone')
      )
  ) <> 4 then

    raise exception 'Unexpected cleanup queue columns';

  end if;

  if not exists (
    select 1
    from pg_class c
    join pg_namespace n
      on n.oid = c.relnamespace
    where n.nspname = 'cocihub_private'
      and c.relname = 'comment_image_cleanup_queue'
      and c.relrowsecurity
  ) then

    raise exception 'Cleanup queue RLS must be enabled';

  end if;

  if not exists (
    select 1
    from pg_trigger t
    where t.tgrelid = 'public.recipe_comments'::regclass
      and t.tgname =
        'recipe_comments_enqueue_removed_images'
      and not t.tgisinternal
      and t.tgenabled in ('O', 'A')
      and t.tgfoid =
        'cocihub_private.enqueue_removed_comment_images()'
        ::regprocedure
  ) then

    raise exception 'Cleanup trigger unavailable';

  end if;

end;
$migration$;


-- =========================================================
-- 2. EXTEND CLEANUP QUEUE
-- =========================================================

alter table cocihub_private.comment_image_cleanup_queue

  add column status text
    not null
    default 'pending',

  add column attempt_count integer
    not null
    default 0,

  add column lease_token uuid,

  add column lease_expires_at timestamptz,

  add column next_attempt_at timestamptz,

  add column last_error_code text,

  add column completed_at timestamptz;


-- =========================================================
-- 3. INITIALIZE EXISTING TASKS
-- =========================================================

update cocihub_private.comment_image_cleanup_queue

set next_attempt_at = queued_at;


alter table cocihub_private.comment_image_cleanup_queue

  alter column next_attempt_at
    set default clock_timestamp(),

  alter column next_attempt_at
    set not null;


-- =========================================================
-- 4. PROCESSING STATE INTEGRITY
-- =========================================================

alter table cocihub_private.comment_image_cleanup_queue

  add constraint comment_cleanup_status_check
    check (
      status in (
        'pending',
        'processing',
        'completed',
        'failed'
      )
    ),

  add constraint comment_cleanup_attempt_count_check
    check (
      attempt_count >= 0
    ),

  add constraint comment_cleanup_lease_check
    check (

      (
        status = 'processing'
        and lease_token is not null
        and lease_expires_at is not null
        and attempt_count > 0
      )

      or

      (
        status <> 'processing'
        and lease_token is null
        and lease_expires_at is null
      )

    ),

  add constraint comment_cleanup_completed_at_check
    check (

      (
        status = 'completed'
        and completed_at is not null
        and completed_at >= queued_at
      )

      or

      (
        status <> 'completed'
        and completed_at is null
      )

    ),

  add constraint comment_cleanup_error_code_check
    check (

      last_error_code is null

      or

      last_error_code ~ '^[a-z0-9_]{1,100}$'

    ),

  add constraint comment_cleanup_failed_state_check
    check (

      status <> 'failed'

      or

      (
        last_error_code is not null
        and attempt_count > 0
      )

    );


-- =========================================================
-- 5. PROCESSING INDEXES
-- =========================================================

create index comment_cleanup_pending_idx

on cocihub_private.comment_image_cleanup_queue (
  next_attempt_at,
  queued_at,
  path
)

where status = 'pending';


create index comment_cleanup_expired_lease_idx

on cocihub_private.comment_image_cleanup_queue (
  lease_expires_at,
  queued_at,
  path
)

where status = 'processing';


-- =========================================================
-- 6. DOCUMENT PROCESSING CONTRACT
-- =========================================================

comment on table
cocihub_private.comment_image_cleanup_queue

is 'Durable community image cleanup queue.
    Completed and failed tasks retain their paths
    to prevent unsafe image reuse.';


comment on column
cocihub_private.comment_image_cleanup_queue.status

is 'Persistent cleanup processing state.';


comment on column
cocihub_private.comment_image_cleanup_queue.lease_token

is 'Exclusive processing reservation token.';


comment on column
cocihub_private.comment_image_cleanup_queue.lease_expires_at

is 'Expiration time of the current processing reservation.';


comment on column
cocihub_private.comment_image_cleanup_queue.last_error_code

is 'Sanitized processing error code.
    Never store credentials or raw provider errors.';


-- =========================================================
-- 7. SECURITY BOUNDARY
-- =========================================================

-- Existing RLS and table permissions remain unchanged.
-- Existing canonical path constraints remain unchanged.
-- Existing transactional enqueue trigger remains unchanged.
-- No processing RPCs are exposed.
-- No worker identity is created.
-- No Storage policies are changed.
-- No Storage objects are deleted.
-- No automatic cleanup processor is activated.
