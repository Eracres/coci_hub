-- CociHub - Phase I.3
-- Bounded, explicitly scoped processing release.
-- Installation does not enable processing.

-- =========================================================
-- 1. VERIFY EXISTING SAFEGUARDS
-- =========================================================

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

  if not exists (
    select 1
    from pg_constraint
    where conrelid =
      'cocihub_cleanup_auth.worker_identity'::regclass
      and conname = 'cleanup_processing_not_released'
      and convalidated
  ) then
    raise exception 'Original processing lock unavailable';
  end if;

  if exists (
    select 1
    from cocihub_cleanup_auth.storage_permit
  ) then
    raise exception 'Unexpected existing Storage permit';
  end if;

  if exists (
    select 1
    from cocihub_private.comment_image_cleanup_queue
    where status = 'processing'
  ) then
    raise exception 'Unexpected active processing task';
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'comment_cleanup_worker_guard'
      and permissive = 'RESTRICTIVE'
  ) then
    raise exception 'Phase H worker guard unavailable';
  end if;
end;
$migration$;

-- =========================================================
-- 2. BOUNDED RELEASE CONFIGURATION
-- =========================================================

alter table cocihub_cleanup_auth.worker_identity
  add column release_path text,
  add column release_started_at timestamptz,
  add column release_expires_at timestamptz;

alter table cocihub_cleanup_auth.worker_identity
  add constraint cleanup_processing_scoped_release
  check (
    (
      not processing_enabled
      and release_path is null
      and release_started_at is null
      and release_expires_at is null
    )
    or
    (
      processing_enabled

      and release_path is not null
      and length(release_path) between 1 and 150

      and release_started_at is not null
      and release_expires_at is not null

      and release_expires_at > release_started_at

      and release_expires_at <=
        release_started_at + interval '5 minutes'
    )
  );

-- =========================================================
-- 3. REPLACE THE PROCESSING ASSERTION
-- =========================================================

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
  for share;

  if not found then
    raise exception 'Cleanup processing disabled'
      using errcode = '42501';
  end if;
end;
$function$;

revoke all on function
  cocihub_cleanup_auth.assert_cleanup_worker_processing()
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

-- =========================================================
-- 4. RELEASE SCOPE PREDICATE
-- =========================================================

create function public.cleanup_worker_release_allows(
  p_path text
)
returns boolean
language sql
volatile
security definer
set search_path = ''
as $function$
  select coalesce(
    p_path is not null

    and auth.uid() is not null

    and (auth.jwt() ->> 'role')
      = 'cocihub_cleanup_worker'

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

        and cocihub_private.is_comment_image_path(
          q.path, q.author_id, q.comment_id
        ) is true
    ),

    false
  );
$function$;

alter function public.cleanup_worker_release_allows(text)
owner to postgres;

revoke all on function
  public.cleanup_worker_release_allows(text)
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant execute on function
  public.cleanup_worker_release_allows(text)
to cocihub_cleanup_worker;

-- =========================================================
-- 5. ADD INDEPENDENT STORAGE RELEASE GUARD
-- =========================================================

create policy comment_cleanup_worker_release_scope
on storage.objects
as restrictive
for all
to cocihub_cleanup_worker
using (
  bucket_id = 'recipe-comment-images'
  and public.cleanup_worker_release_allows(name)
)
with check (false);

-- Existing Phase H permit and operation guards
-- continue to apply independently.

-- =========================================================
-- 6. SCOPED CLAIM USING EXISTING PROCESSOR
-- =========================================================

create or replace function
  public.worker_claim_comment_image_cleanup()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_task jsonb;
begin
  perform
    cocihub_cleanup_auth.assert_cleanup_worker_processing();

  -- Prevent unrelated exhausted-task recovery during
  -- the initial single-path integration release.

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
    -- Raising rolls back the original claim.
    raise exception 'Claim outside release scope'
      using errcode = '42501';
  end if;

  return v_task;
end;
$function$;

-- =========================================================
-- 7. PRESERVE EXISTING H.2 AUTHORIZATION IMPLEMENTATION
-- =========================================================

-- Move the existing authorization implementation into
-- the private schema, then add a narrow public wrapper.

alter function
  public.worker_authorize_comment_image_cleanup(text, uuid)
set schema cocihub_cleanup_auth;

revoke all on function
  cocihub_cleanup_auth.worker_authorize_comment_image_cleanup(
    text, uuid
  )
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

create function
  public.worker_authorize_comment_image_cleanup(
    p_path text,
    p_lease_token uuid
  )
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform
    cocihub_cleanup_auth.assert_cleanup_worker_processing();

  if public.cleanup_worker_release_allows(p_path)
    is not true
  then
    raise exception 'Authorization outside release scope'
      using errcode = '42501';
  end if;

  return
    cocihub_cleanup_auth.worker_authorize_comment_image_cleanup(
      p_path, p_lease_token
    );
end;
$function$;

-- =========================================================
-- 8. RESTRICT COMPLETION AND FAILURE REGISTRATION
-- =========================================================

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
begin
  perform
    cocihub_cleanup_auth.assert_cleanup_worker_processing();

  if public.cleanup_worker_release_allows(p_path)
    is not true
  then
    raise exception 'Completion outside release scope'
      using errcode = '42501';
  end if;

  perform public.complete_comment_image_cleanup(
    p_path, p_lease_token
  );
end;
$function$;

create or replace function
  public.worker_fail_comment_image_cleanup(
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
begin
  perform
    cocihub_cleanup_auth.assert_cleanup_worker_processing();

  if public.cleanup_worker_release_allows(p_path)
    is not true
  then
    raise exception 'Failure outside release scope'
      using errcode = '42501';
  end if;

  return public.fail_comment_image_cleanup(
    p_path,
    p_lease_token,
    p_error_code,
    p_retryable
  );
end;
$function$;

-- =========================================================
-- 9. VERIFY AND PRESERVE WORKER RPC ACLS
-- =========================================================

alter function public.worker_claim_comment_image_cleanup()
owner to postgres;

alter function
  public.worker_authorize_comment_image_cleanup(text, uuid)
owner to postgres;

alter function
  public.worker_complete_comment_image_cleanup(text, uuid)
owner to postgres;

alter function
  public.worker_fail_comment_image_cleanup(
    text, uuid, text, boolean
  )
owner to postgres;

revoke all on function
  public.worker_claim_comment_image_cleanup(),
  public.worker_authorize_comment_image_cleanup(text, uuid),
  public.worker_complete_comment_image_cleanup(text, uuid),
  public.worker_fail_comment_image_cleanup(
    text, uuid, text, boolean
  )
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant execute on function
  public.worker_claim_comment_image_cleanup(),
  public.worker_authorize_comment_image_cleanup(text, uuid),
  public.worker_complete_comment_image_cleanup(text, uuid),
  public.worker_fail_comment_image_cleanup(
    text, uuid, text, boolean
  )
to cocihub_cleanup_worker;

-- =========================================================
-- 10. REPLACE ABSOLUTE LOCK WITH SCOPED LOCK
-- =========================================================

-- All new safeguards are installed before removing
-- the original absolute constraint.

alter table cocihub_cleanup_auth.worker_identity
drop constraint cleanup_processing_not_released;

do $migration$
begin
  if exists (
    select 1
    from cocihub_cleanup_auth.worker_identity
    where processing_enabled
       or release_path is not null
       or release_started_at is not null
       or release_expires_at is not null
  ) then
    raise exception 'Unexpected activation';
  end if;

  if exists (
    select 1
    from cocihub_cleanup_auth.storage_permit
  ) then
    raise exception 'Unexpected authorization';
  end if;
end;
$migration$;

comment on table cocihub_cleanup_auth.worker_identity
is 'Dedicated cleanup identity. Initial integrated release
requires an explicitly scoped path and a time window
of at most five minutes. Installation leaves it disabled.';

-- No Storage metadata mutations.
-- No queue claims.
-- No automatic activation.
-- No scheduler or application cutover.

notify pgrst, 'reload schema';
