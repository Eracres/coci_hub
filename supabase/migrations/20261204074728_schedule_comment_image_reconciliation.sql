-- CociHub - Phase I.7.2
-- Bounded scheduled reconciliation.
-- Scheduler and reconciliation remain disabled.

-- ========================================================
-- 1. VERIFY EXISTING SAFEGUARDS
-- ========================================================

do $migration$
begin
  if current_user <> 'postgres' then
    raise exception 'Owner migration required';
  end if;

  if to_regprocedure(
    'cocihub_private.reconcile_comment_images(uuid,integer,boolean)'
  ) is null then
    raise exception 'Reconciliation function unavailable';
  end if;

  if exists (
    select 1
    from cocihub_cleanup_auth.worker_identity
    where automatic_processing_enabled
      or processing_enabled
  ) then
    raise exception 'Processing must remain disabled';
  end if;

  if exists (
    select 1
    from cocihub_cleanup_auth.storage_permit
  ) then
    raise exception 'Unexpected Storage permit';
  end if;

  if exists (
    select 1
    from cocihub_private.comment_image_cleanup_queue
    where status = 'processing'
  ) then
    raise exception 'Unexpected active cleanup task';
  end if;
end;
$migration$;


-- ========================================================
-- 2. ENABLE SUPABASE CRON
-- ========================================================

create extension if not exists pg_cron
with schema pg_catalog;

grant usage on schema cron to postgres;

grant all privileges
on all tables in schema cron
to postgres;


-- ========================================================
-- 3. PRIVATE RECONCILIATION STATE
-- ========================================================

create table cocihub_cleanup_auth.reconciliation_schedule (
  singleton boolean primary key
    default true check (singleton),

  enabled boolean not null default false,

  cursor uuid,

  completed_sweeps bigint not null default 0
    check (completed_sweeps >= 0),

  last_run_at timestamptz,

  last_result jsonb,

  created_at timestamptz not null
    default clock_timestamp()
);

alter table
  cocihub_cleanup_auth.reconciliation_schedule
owner to postgres;

alter table
  cocihub_cleanup_auth.reconciliation_schedule
enable row level security;

revoke all on table
  cocihub_cleanup_auth.reconciliation_schedule
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker, supabase_auth_admin;

insert into
  cocihub_cleanup_auth.reconciliation_schedule (
    singleton,
    enabled
  )
values (true, false);


-- ========================================================
-- 4. BOUNDED RECONCILIATION RUNNER
-- ========================================================

create function
  cocihub_cleanup_auth.run_scheduled_comment_reconciliation()
returns jsonb
language plpgsql
security invoker
set search_path = ''
set lock_timeout = '2s'
as $function$
declare
  v_config
    cocihub_cleanup_auth.reconciliation_schedule%rowtype;

  v_result jsonb;
  v_cursor uuid;
begin
  if current_user <> 'postgres' then
    raise exception 'Reconciliation owner required'
      using errcode = '42501';
  end if;

  -- Serialize scheduled reconciliation runs.
  select s.*
  into v_config
  from cocihub_cleanup_auth.reconciliation_schedule s
  where s.singleton
  for update skip locked;

  if not found then
    return jsonb_build_object(
      'status', 'busy_or_unavailable'
    );
  end if;

  if not v_config.enabled then
    return jsonb_build_object(
      'status', 'disabled'
    );
  end if;

  -- Do not process during an upload cutover quarantine.
  if not exists (
    select 1
    from cocihub_private.comment_image_upload_cutover
    where singleton
      and legacy_signed_not_before <= clock_timestamp()
  ) then
    return jsonb_build_object(
      'status', 'quarantine'
    );
  end if;

  -- Reuse the existing validated reconciler.
  -- No direct Storage deletion is performed.
  v_result :=
    cocihub_private.reconcile_comment_images(
      v_config.cursor,
      100,
      true
    );

  if jsonb_typeof(v_result) is distinct from 'object'
    or (v_result ->> 'mode') is distinct from 'apply'
    or not (v_result ? 'next_cursor')
    or not (v_result ? 'scanned')
  then
    raise exception 'Invalid reconciliation result';
  end if;

  v_cursor :=
    (v_result ->> 'next_cursor')::uuid;

  -- Persist cursor only when reconciliation succeeds.
  -- A failed transaction preserves the previous cursor.
  update cocihub_cleanup_auth.reconciliation_schedule
  set
    cursor = v_cursor,

    completed_sweeps =
      completed_sweeps +
      case when v_cursor is null then 1 else 0 end,

    last_run_at = clock_timestamp(),
    last_result = v_result
  where singleton;

  return jsonb_build_object(
    'status', 'completed',
    'scanned', v_result -> 'scanned',
    'counts', v_result -> 'counts',
    'next_cursor', v_cursor,
    'sweep_completed', v_cursor is null
  );
end;
$function$;

alter function
  cocihub_cleanup_auth.run_scheduled_comment_reconciliation()
owner to postgres;

revoke all on function
  cocihub_cleanup_auth.run_scheduled_comment_reconciliation()
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker, supabase_auth_admin;


-- ========================================================
-- 5. REGISTER INACTIVE CRON JOB
-- ========================================================

do $migration$
declare
  v_job_id bigint;
begin
  if exists (
    select 1
    from cron.job
    where jobname =
      'cocihub-comment-image-reconciliation'
  ) then
    raise exception 'Unexpected existing reconciliation job';
  end if;

  v_job_id := cron.schedule(
    'cocihub-comment-image-reconciliation',
    '0 * * * *',
    'select cocihub_cleanup_auth.run_scheduled_comment_reconciliation();'
  );

  perform cron.alter_job(
    job_id := v_job_id,
    active := false
  );

  if not exists (
    select 1
    from cron.job
    where jobid = v_job_id
      and not active
      and username = 'postgres'
      and database = current_database()
  ) then
    raise exception 'Inactive cron registration failed';
  end if;
end;
$migration$;


-- ========================================================
-- 6. DOCUMENTATION
-- ========================================================

comment on table
  cocihub_cleanup_auth.reconciliation_schedule
is 'Private bounded reconciliation cursor and execution state.
Disabled by default independently of the cron job.';

comment on function
  cocihub_cleanup_auth.run_scheduled_comment_reconciliation()
is 'Owner-only scheduled reconciliation.
Processes a bounded page and persists its cursor atomically.
Does not perform physical Storage deletion.';

-- Cron job: disabled.
-- Reconciliation runner: disabled.
-- Automatic cleanup worker: disabled.
-- No HTTP requests or new secrets.
-- No production activation.
