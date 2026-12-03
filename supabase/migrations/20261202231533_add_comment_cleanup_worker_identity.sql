-- CociHub - Phase D
-- Dedicated cleanup worker identity.
-- Processing and Storage deletion remain disabled.

-- =========================================================
-- 1. PRECONDITIONS
-- =========================================================

do $migration$
begin
  if exists (
    select 1 from pg_roles
    where rolname = 'cocihub_cleanup_worker'
  ) then
    raise exception 'Cleanup worker role already exists';
  end if;

  if to_regclass(
    'cocihub_image_auth.reader_identity'
  ) is null then
    raise exception 'Image reader identity registry unavailable';
  end if;

  if not exists (
    select 1
    from pg_proc p
    where p.oid =
      'public.recipe_image_access_token_hook(jsonb)'::regprocedure
      and not p.prosecdef
      and pg_get_userbyid(p.proowner) = 'postgres'
      and position(
        'cocihub_image_auth.reader_identity' in p.prosrc
      ) > 0
      and position(
        'cocihub_image_reader' in p.prosrc
      ) > 0
      and position(
        'cocihub_cleanup_worker' in p.prosrc
      ) = 0
  ) then
    raise exception 'Unexpected authentication hook definition';
  end if;
end;
$migration$;

-- =========================================================
-- 2. DEDICATED POSTGRESQL ROLE
-- =========================================================

create role cocihub_cleanup_worker
  nologin
  noinherit
  nosuperuser
  nocreatedb
  nocreaterole
  noreplication
  nobypassrls;

grant cocihub_cleanup_worker to authenticator;

grant usage on schema public
to cocihub_cleanup_worker;

-- No Storage privileges are granted.

-- =========================================================
-- 3. PRIVATE IDENTITY REGISTRY
-- =========================================================

create schema cocihub_cleanup_auth
authorization postgres;

revoke all on schema cocihub_cleanup_auth
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant usage on schema cocihub_cleanup_auth
to supabase_auth_admin;

create table cocihub_cleanup_auth.worker_identity (
  singleton boolean primary key default true
    check (singleton),

  user_id uuid not null unique
    references auth.users(id) on delete restrict,

  enabled boolean not null default false,

  processing_enabled boolean not null default false,

  created_at timestamptz not null default clock_timestamp(),

  constraint cleanup_processing_requires_identity
    check (not processing_enabled or enabled),

  -- Explicit future migration required to release processing.
  constraint cleanup_processing_not_released
    check (processing_enabled is false)
);

alter table cocihub_cleanup_auth.worker_identity
enable row level security;

revoke all on table cocihub_cleanup_auth.worker_identity
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant select
on cocihub_cleanup_auth.worker_identity
to supabase_auth_admin;

create policy cleanup_identity_auth_hook_read
on cocihub_cleanup_auth.worker_identity
for select
to supabase_auth_admin
using (true);

-- =========================================================
-- 4. EXTEND EXISTING AUTHENTICATION HOOK
-- =========================================================

create or replace function
  public.recipe_image_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $function$
declare
  v_enabled boolean;
  v_user_id uuid := (event ->> 'user_id')::uuid;
begin
  -- New cleanup worker identity.

  select identity.enabled
  into v_enabled
  from cocihub_cleanup_auth.worker_identity identity
  where identity.user_id = v_user_id;

  if found then
    if v_enabled is not true then
      raise exception 'Technical cleanup identity is disabled';
    end if;

    if exists (
      select 1
      from cocihub_image_auth.reader_identity identity
      where identity.user_id = v_user_id
    ) then
      raise exception 'Conflicting technical identities';
    end if;

    if (event -> 'claims' ->> 'sub')
        is distinct from (event ->> 'user_id')
      or (event -> 'claims' ->> 'role')
        is distinct from 'authenticated'
      or coalesce(
        event ->> 'authentication_method', ''
      ) not in ('password', 'token_refresh')
    then
      raise exception 'Invalid technical cleanup authentication';
    end if;

    return jsonb_set(
      event,
      '{claims,role}',
      to_jsonb('cocihub_cleanup_worker'::text),
      false
    );
  end if;

  -- Existing reader logic preserved.

  select identity.enabled
  into v_enabled
  from cocihub_image_auth.reader_identity identity
  where identity.user_id = v_user_id;

  if not found then
    return event;
  end if;

  if v_enabled is not true then
    raise exception 'Technical image identity is disabled';
  end if;

  if (event -> 'claims' ->> 'sub')
      is distinct from (event ->> 'user_id')
    or (event -> 'claims' ->> 'role')
      is distinct from 'authenticated'
    or coalesce(
      event ->> 'authentication_method', ''
    ) not in ('password', 'token_refresh')
  then
    raise exception 'Invalid technical image authentication';
  end if;

  return jsonb_set(
    event,
    '{claims,role}',
    to_jsonb('cocihub_image_reader'::text),
    false
  );
end;
$function$;

revoke all on function
  public.recipe_image_access_token_hook(jsonb)
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant execute on function
  public.recipe_image_access_token_hook(jsonb)
to supabase_auth_admin;

-- =========================================================
-- 5. SERVER-SIDE PROCESSING GATE
-- =========================================================

create function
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
  from cocihub_cleanup_auth.worker_identity identity
  where identity.user_id = auth.uid()
    and identity.enabled
    and identity.processing_enabled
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
-- 6. GUARDED WORKER RPC WRAPPERS
-- =========================================================

create function public.worker_claim_comment_image_cleanup()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform
    cocihub_cleanup_auth.assert_cleanup_worker_processing();

  return public.claim_comment_image_cleanup();
end;
$function$;

alter function public.worker_claim_comment_image_cleanup()
owner to postgres;

revoke all on function public.worker_claim_comment_image_cleanup()
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant execute on function public.worker_claim_comment_image_cleanup()
to cocihub_cleanup_worker;


create function public.worker_authorize_comment_image_cleanup(p_path text, p_lease_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform
    cocihub_cleanup_auth.assert_cleanup_worker_processing();

  return public.authorize_comment_image_cleanup(p_path, p_lease_token);
end;
$function$;

alter function public.worker_authorize_comment_image_cleanup(text, uuid)
owner to postgres;

revoke all on function public.worker_authorize_comment_image_cleanup(text, uuid)
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant execute on function public.worker_authorize_comment_image_cleanup(text, uuid)
to cocihub_cleanup_worker;


create function public.worker_complete_comment_image_cleanup(p_path text, p_lease_token uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform
    cocihub_cleanup_auth.assert_cleanup_worker_processing();

  perform public.complete_comment_image_cleanup(p_path, p_lease_token);
end;
$function$;

alter function public.worker_complete_comment_image_cleanup(text, uuid)
owner to postgres;

revoke all on function public.worker_complete_comment_image_cleanup(text, uuid)
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant execute on function public.worker_complete_comment_image_cleanup(text, uuid)
to cocihub_cleanup_worker;


create function public.worker_fail_comment_image_cleanup(p_path text, p_lease_token uuid, p_error_code text, p_retryable boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform
    cocihub_cleanup_auth.assert_cleanup_worker_processing();

  return public.fail_comment_image_cleanup(p_path, p_lease_token, p_error_code, p_retryable);
end;
$function$;

alter function public.worker_fail_comment_image_cleanup(text, uuid, text, boolean)
owner to postgres;

revoke all on function public.worker_fail_comment_image_cleanup(text, uuid, text, boolean)
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant execute on function public.worker_fail_comment_image_cleanup(text, uuid, text, boolean)
to cocihub_cleanup_worker;


-- =========================================================
-- 7. SAFETY BOUNDARY
-- =========================================================

comment on table cocihub_cleanup_auth.worker_identity
is 'Dedicated cleanup identity. Processing cannot be released
without a separate reviewed migration.';

-- Original processing RPCs remain restricted.
-- No Storage deletion permissions.
-- No technical Auth user created by this migration.

notify pgrst, 'reload schema';
