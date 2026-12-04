-- CociHub - Phase I.7.1
-- Automatic session-bound scoped cleanup claims.
-- Installation leaves all processing disabled.

-- ========================================================
-- 1. SECURITY PRECONDITIONS
-- ========================================================

do $migration$
begin
  perform set_config('lock_timeout', '5s', true);

  lock table cocihub_cleanup_auth.worker_identity
    in access exclusive mode;

  if exists (
    select 1
    from cocihub_cleanup_auth.worker_identity
    where processing_enabled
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
    raise exception 'Unexpected active task';
  end if;

  if (
    select count(*)
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and permissive = 'RESTRICTIVE'
      and policyname in (
        'comment_cleanup_worker_guard',
        'comment_cleanup_worker_release_scope'
      )
  ) <> 2 then
    raise exception 'Existing Storage safeguards unavailable';
  end if;

  if has_function_privilege(
    'cocihub_cleanup_worker',
    'public.claim_comment_image_cleanup()',
    'EXECUTE'
  ) then
    raise exception 'Unexpected direct claim permission';
  end if;
end;
$migration$;


-- ========================================================
-- 2. AUTOMATIC PROCESSING CONFIGURATION
-- ========================================================

alter table cocihub_cleanup_auth.worker_identity
  add column automatic_processing_enabled boolean
    not null default false,

  add column release_session_id uuid;

alter table cocihub_cleanup_auth.worker_identity
  add constraint cleanup_automatic_requires_identity
    check (
      not automatic_processing_enabled or enabled
    ),

  add constraint cleanup_release_session_check
    check (
      (
        automatic_processing_enabled
        and processing_enabled
        and release_session_id is not null
      )
      or
      (
        (
          not automatic_processing_enabled
          or not processing_enabled
        )
        and release_session_id is null
      )
    );


-- ========================================================
-- 3. SESSION-BOUND PROCESSING ASSERTION
-- ========================================================

create or replace function
  cocihub_cleanup_auth.assert_cleanup_worker_processing()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null
    or (auth.jwt() ->> 'role')
      is distinct from 'cocihub_cleanup_worker'
  then
    raise exception 'Invalid cleanup worker identity'
      using errcode = '42501';
  end if;

  perform 1
  from cocihub_cleanup_auth.worker_identity i
  where i.singleton
    and i.user_id = auth.uid()
    and i.enabled
    and i.processing_enabled
    and i.release_path is not null
    and i.release_started_at <= clock_timestamp()
    and i.release_expires_at > clock_timestamp()
    and (
      not i.automatic_processing_enabled
      or i.release_session_id::text =
        (auth.jwt() ->> 'session_id')
    )
  for share;

  if not found then
    raise exception 'Cleanup processing unavailable'
      using errcode = '42501';
  end if;
end;
$function$;


-- ========================================================
-- 4. SESSION-BOUND STORAGE RELEASE SCOPE
-- ========================================================

create or replace function
  public.cleanup_worker_release_allows(p_path text)
returns boolean
language sql
volatile
security definer
set search_path = ''
as $function$
  select coalesce(
    p_path is not null

    and auth.uid() is not null

    and (auth.jwt() ->> 'role') =
      'cocihub_cleanup_worker'

    and exists (
      select 1
      from cocihub_cleanup_auth.worker_identity i

      join cocihub_private.comment_image_cleanup_queue q
        on q.path = i.release_path

      where i.singleton
        and i.enabled
        and i.processing_enabled
        and i.user_id = auth.uid()
        and i.release_path = p_path
        and i.release_started_at <= clock_timestamp()
        and i.release_expires_at > clock_timestamp()

        and (
          not i.automatic_processing_enabled
          or i.release_session_id::text =
            (auth.jwt() ->> 'session_id')
        )

        and cocihub_private.is_comment_image_path(
          q.path, q.author_id, q.comment_id
        ) is true
    ),

    false
  );
$function$;


-- ========================================================
-- 5. AUTOMATIC CLAIM AND SCOPED RELEASE
-- ========================================================

create or replace function
  public.worker_claim_comment_image_cleanup()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_identity cocihub_cleanup_auth.worker_identity%rowtype;
  v_task jsonb;
  v_session text;
  v_now timestamptz;
begin
  if auth.uid() is null
    or (auth.jwt() ->> 'role')
      is distinct from 'cocihub_cleanup_worker'
  then
    raise exception 'Invalid cleanup worker identity'
      using errcode = '42501';
  end if;

  -- Serialize automatic claims through the singleton.
  select i.* into v_identity
  from cocihub_cleanup_auth.worker_identity i
  where i.singleton
    and i.user_id = auth.uid()
    and i.enabled
  for update;

  if not found then
    raise exception 'Cleanup identity unavailable'
      using errcode = '42501';
  end if;

  -- Preserve the existing manually scoped mode.
  if not v_identity.automatic_processing_enabled then

    perform
      cocihub_cleanup_auth.assert_cleanup_worker_processing();

    if exists (
      select 1
      from cocihub_private.comment_image_cleanup_queue q
      where q.attempt_count >= 5
        and (
          q.status = 'pending'
          or (
            q.status = 'processing'
            and q.lease_expires_at <= clock_timestamp()
          )
        )
    ) then
      raise exception 'Exhausted tasks require review'
        using errcode = '55000';
    end if;

    v_task := public.claim_comment_image_cleanup();

    if v_task is null then
      return null;
    end if;

    if public.cleanup_worker_release_allows(
      v_task ->> 'path'
    ) is not true then
      raise exception 'Claim outside release scope'
        using errcode = '42501';
    end if;

    return v_task;
  end if;

  -- Automatic mode requires a valid Auth session.
  v_session := auth.jwt() ->> 'session_id';

  if v_session is null
    or v_session !~
      '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  then
    raise exception 'Invalid cleanup session'
      using errcode = '42501';
  end if;

  -- Do not consume attempts during legacy upload quarantine.
  if not exists (
    select 1
    from cocihub_private.comment_image_upload_cutover
    where singleton
      and legacy_signed_not_before <= clock_timestamp()
  ) then
    raise exception 'Legacy upload quarantine is active'
      using errcode = 'PZC06';
  end if;

  v_now := clock_timestamp();

  -- Never replace a live release.
  if v_identity.processing_enabled
    and v_identity.release_expires_at > v_now
  then
    return null;
  end if;

  -- Do not overlap an outstanding lease or permit.
  if exists (
    select 1
    from cocihub_private.comment_image_cleanup_queue q
    where q.status = 'processing'
      and q.lease_expires_at > v_now
  )
  or exists (
    select 1
    from cocihub_cleanup_auth.storage_permit p
    where p.expires_at > v_now
  ) then
    return null;
  end if;

  -- Remove only expired permits.
  delete from cocihub_cleanup_auth.storage_permit
  where expires_at <= v_now;

  -- Close an expired release before selecting another task.
  update cocihub_cleanup_auth.worker_identity
  set
    processing_enabled = false,
    release_path = null,
    release_session_id = null,
    release_started_at = null,
    release_expires_at = null
  where singleton;

  -- Reuse the existing queue claiming and retry mechanism.
  v_task := public.claim_comment_image_cleanup();

  if v_task is null then
    return null;
  end if;

  -- The release and claim commit atomically.
  update cocihub_cleanup_auth.worker_identity
  set
    processing_enabled = true,
    release_path = v_task ->> 'path',
    release_session_id = v_session::uuid,
    release_started_at = clock_timestamp(),
    release_expires_at =
      (v_task ->> 'lease_expires_at')::timestamptz
  where singleton;

  if public.cleanup_worker_release_allows(
    v_task ->> 'path'
  ) is not true then
    raise exception 'Automatic scope validation failed'
      using errcode = '42501';
  end if;

  return v_task;
end;
$function$;


-- ========================================================
-- 6. CLOSE SUCCESSFUL AUTOMATIC RELEASES
-- ========================================================

create or replace function
  public.worker_complete_comment_image_cleanup(
    p_path text,
    p_lease_token uuid
  )
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_automatic boolean;
begin
  -- Acquire the identity lock before path and queue locks.
  select i.automatic_processing_enabled
  into v_automatic
  from cocihub_cleanup_auth.worker_identity i
  where i.singleton
    and i.user_id = auth.uid()
    and i.enabled
  for update;

  if not found then
    raise exception 'Cleanup identity unavailable'
      using errcode = '42501';
  end if;

  perform
    cocihub_cleanup_auth.assert_cleanup_worker_processing();

  if public.cleanup_worker_release_allows(p_path)
    is not true
  then
    raise exception 'Completion outside release scope'
      using errcode = '42501';
  end if;

  -- Existing guarded completion requires metadata absence.
  perform public.complete_comment_image_cleanup(
    p_path, p_lease_token
  );

  if v_automatic then

    delete from cocihub_cleanup_auth.storage_permit p
    where p.path = p_path
      and p.lease_token = p_lease_token
      and p.user_id = auth.uid()
      and p.session_id::text =
        (auth.jwt() ->> 'session_id');

    update cocihub_cleanup_auth.worker_identity
    set
      processing_enabled = false,
      release_path = null,
      release_session_id = null,
      release_started_at = null,
      release_expires_at = null
    where singleton;

  end if;
end;
$function$;


-- ========================================================
-- 7. EFFECTIVE EXECUTION PRIVILEGES
-- ========================================================

revoke all on function
  cocihub_cleanup_auth.assert_cleanup_worker_processing()
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

revoke all on function
  public.cleanup_worker_release_allows(text),
  public.worker_claim_comment_image_cleanup(),
  public.worker_complete_comment_image_cleanup(text, uuid)
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant execute on function
  public.cleanup_worker_release_allows(text),
  public.worker_claim_comment_image_cleanup(),
  public.worker_complete_comment_image_cleanup(text, uuid)
to cocihub_cleanup_worker;

-- Existing authorization and failure wrappers use the
-- strengthened assertion and scoped release predicate.
--
-- Failure deliberately preserves the release window
-- until expiry. An uncertain external request must not
-- immediately overlap another processing attempt.


-- ========================================================
-- 8. DOCUMENTATION AND DISABLED DEFAULT
-- ========================================================

comment on column
  cocihub_cleanup_auth.worker_identity.automatic_processing_enabled
is 'Explicit owner-controlled authorization for automatic scoped
claims. Disabled by default. Not a general Storage permission.';

comment on column
  cocihub_cleanup_auth.worker_identity.release_session_id
is 'Authenticated session bound to the current automatic release.';

do $migration$
begin
  if exists (
    select 1
    from cocihub_cleanup_auth.worker_identity
    where automatic_processing_enabled
      or processing_enabled
      or release_session_id is not null
  ) then
    raise exception 'Unexpected automatic activation';
  end if;
end;
$migration$;

notify pgrst, 'reload schema';

-- No Storage object deletion.
-- No scheduler installation.
-- No production activation.
