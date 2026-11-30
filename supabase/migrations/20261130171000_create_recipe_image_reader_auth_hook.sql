-- =========================================================
-- CociHub
-- AUD-143.6.2.2.B
-- Dedicated recipe image reader authentication
-- =========================================================

-- 1. Private authentication configuration

create schema cocihub_image_auth;

revoke all on schema cocihub_image_auth
from public, anon, authenticated,
     service_role, cocihub_image_reader;

grant usage on schema cocihub_image_auth
to supabase_auth_admin;


-- 2. Dedicated backend identity configuration

create table cocihub_image_auth.reader_identity (

  singleton boolean primary key
    default true
    check (singleton = true),

  user_id uuid not null unique
    references auth.users(id)
    on delete restrict,

  enabled boolean not null default false,

  created_at timestamptz not null default now()

);

alter table cocihub_image_auth.reader_identity
enable row level security;

revoke all on table cocihub_image_auth.reader_identity
from public, anon, authenticated, service_role,
     cocihub_image_reader, supabase_auth_admin;

grant select
on table cocihub_image_auth.reader_identity
to supabase_auth_admin;

create policy image_reader_auth_hook_select

on cocihub_image_auth.reader_identity

for select

to supabase_auth_admin

using (true);


-- 3. Custom Access Token Hook

create function public.recipe_image_access_token_hook(
  event jsonb
)

returns jsonb

language plpgsql

stable

security invoker

set search_path = ''

as $function$

declare

  v_enabled boolean;

begin

  select identity.enabled

  into v_enabled

  from cocihub_image_auth.reader_identity as identity

  where identity.user_id =
    (event ->> 'user_id')::uuid;


  -- Ordinary users retain their original claims.

  if not found then

    return event;

  end if;


  -- Disabled technical identities must not receive
  -- new access tokens.

  if v_enabled is not true then

    raise exception
      'Technical image identity is disabled';

  end if;


  -- Validate the original identity and login method.

  if (event -> 'claims' ->> 'sub')
      is distinct from (event ->> 'user_id')

    or (event -> 'claims' ->> 'role')
      is distinct from 'authenticated'

    or coalesce(
      event ->> 'authentication_method', ''
    ) not in ('password', 'token_refresh')

  then

    raise exception
      'Invalid technical image authentication';

  end if;


  -- Replace only the PostgreSQL role claim.

  return jsonb_set(

    event,

    '{claims,role}',

    to_jsonb('cocihub_image_reader'::text),

    false

  );

end;

$function$;


-- 4. Restrict hook execution

revoke all
on function public.recipe_image_access_token_hook(jsonb)
from public, anon, authenticated,
     service_role, cocihub_image_reader;

grant usage on schema public
to supabase_auth_admin;

grant execute
on function public.recipe_image_access_token_hook(jsonb)
to supabase_auth_admin;


-- 5. Environment-specific configuration

-- The technical user UUID is intentionally not stored
-- in this migration.
--
-- Register the dedicated identity separately in each
-- environment before activating the Auth Hook.
--
-- Disable the identity through enabled = false.
-- Do not remove its configuration while the account
-- remains active.
