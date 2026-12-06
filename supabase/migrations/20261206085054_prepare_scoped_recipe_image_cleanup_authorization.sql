-- Audit 14: Isolated main recipe image cleanup identity.
-- No account registration, activation or automatic deletion.

-- ========================================================
-- DEDICATED POSTGRESQL ROLE
-- ========================================================

create role cocihub_recipe_cleanup_worker
    nologin
    noinherit
    nosuperuser
    nocreatedb
    nocreaterole
    noreplication
    nobypassrls;

grant cocihub_recipe_cleanup_worker to authenticator;

grant usage on schema public, storage
to cocihub_recipe_cleanup_worker;

grant select, delete on table storage.objects
to cocihub_recipe_cleanup_worker;

-- ========================================================
-- PRIVATE AUTHORIZATION SCHEMA
-- ========================================================

create schema cocihub_recipe_cleanup_auth
authorization postgres;

revoke all on schema cocihub_recipe_cleanup_auth
from public, anon, authenticated, service_role,
    supabase_auth_admin, cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

grant usage on schema cocihub_recipe_cleanup_auth
to supabase_auth_admin;

create table cocihub_recipe_cleanup_auth.worker_identity (

    singleton boolean primary key default true
        check (singleton),

    user_id uuid not null unique
        references auth.users(id) on delete restrict,

    enabled boolean not null default false,

    created_at timestamptz not null
        default clock_timestamp()

);

alter table cocihub_recipe_cleanup_auth.worker_identity
enable row level security;

revoke all on table
    cocihub_recipe_cleanup_auth.worker_identity
from public, anon, authenticated, service_role,
    supabase_auth_admin, cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

grant select on table
    cocihub_recipe_cleanup_auth.worker_identity
to supabase_auth_admin;

create policy main_recipe_cleanup_identity_hook_read
on cocihub_recipe_cleanup_auth.worker_identity
for select
to supabase_auth_admin
using (true);

-- ========================================================
-- SINGLE SHORT-LIVED STORAGE PERMIT
-- ========================================================

create table cocihub_recipe_cleanup_auth.storage_permit (

    singleton boolean primary key default true
        check (singleton),

    image_path text not null,

    claim_token uuid not null,

    user_id uuid not null,

    session_id uuid not null,

    object_id uuid not null,

    object_owner_id text not null,

    object_updated_at timestamptz not null,

    issued_at timestamptz not null,

    expires_at timestamptz not null,

    constraint main_cleanup_permit_path_check
        check (
            cocihub_private.recipe_image_cleanup_recipe_id(
                image_path
            ) is not null
            and split_part(image_path, '/', 3)
                like 'main-%'
        ),

    constraint main_cleanup_permit_expiry_check
        check (
            expires_at > issued_at
            and expires_at <=
                issued_at + interval '45 seconds'
        )

);

alter table cocihub_recipe_cleanup_auth.storage_permit
enable row level security;

revoke all on table
    cocihub_recipe_cleanup_auth.storage_permit
from public, anon, authenticated, service_role,
    supabase_auth_admin, cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

-- ========================================================
-- EXTEND THE EXISTING AUTH HOOK
-- WITHOUT REPLACING ITS PREVIOUS LOGIC
-- ========================================================

do $patch$
declare

    v_source text;

    v_anchor constant text :=
        '-- New cleanup worker identity.';

    v_branch constant text := $branch$

  -- Independent main recipe cleanup identity.

  select identity.enabled
  into v_enabled
  from cocihub_recipe_cleanup_auth.worker_identity identity
  where identity.user_id = v_user_id;

  if found then

    if v_enabled is not true then
      raise exception 'Main recipe cleanup identity is disabled';
    end if;

    if exists (
      select 1
      from cocihub_cleanup_auth.worker_identity identity
      where identity.user_id = v_user_id
    ) or exists (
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
      raise exception 'Invalid main recipe cleanup authentication';
    end if;

    return jsonb_set(
      event,
      '{claims,role}',
      to_jsonb('cocihub_recipe_cleanup_worker'::text),
      false
    );

  end if;

$branch$;

begin

    v_source := pg_get_functiondef(
        'public.recipe_image_access_token_hook(jsonb)'::regprocedure
    );

    if length(v_source) -
       length(replace(v_source, v_anchor, ''))
       <> length(v_anchor)
    then
        raise exception 'Unexpected existing Auth Hook definition';
    end if;

    if not exists (
        select 1
        from pg_proc
        where oid =
            'public.recipe_image_access_token_hook(jsonb)'::regprocedure
          and not prosecdef
          and provolatile = 's'
          and pg_get_userbyid(proowner) = 'postgres'
    ) then
        raise exception 'Unexpected Auth Hook security';
    end if;

    execute replace(
        v_source,
        v_anchor,
        v_branch || v_anchor
    );

end;
$patch$;

-- ========================================================
-- OWNER-ONLY PERMIT ISSUANCE
-- ========================================================

create function
cocihub_recipe_cleanup_auth.authorize_recipe_image_cleanup(
    p_path text,
    p_claim_token uuid,
    p_session_id uuid
)
returns boolean
language plpgsql
volatile
set search_path = ''
as $function$
declare

    v_worker uuid;

    v_task
        cocihub_private.recipe_image_cleanup_queue%rowtype;

    v_object record;

    v_now timestamptz;

begin

    if p_claim_token is null
       or p_session_id is null
       or cocihub_private.recipe_image_cleanup_recipe_id(
           p_path
       ) is null
       or split_part(p_path, '/', 3)
            not like 'main-%'
    then
        raise exception 'Invalid recipe cleanup authorization'
            using errcode = '22023';
    end if;

    select user_id
    into v_worker
    from cocihub_recipe_cleanup_auth.worker_identity
    where singleton and enabled
    for share;

    if not found then
        raise exception 'Recipe cleanup identity unavailable'
            using errcode = '42501';
    end if;

    if not exists (
        select 1
        from auth.sessions
        where id = p_session_id
          and user_id = v_worker
    ) then
        raise exception 'Recipe cleanup session unavailable'
            using errcode = '42501';
    end if;

    perform cocihub_private.lock_recipe_image_cleanup_path(
        p_path
    );

    select *
    into v_task
    from cocihub_private.recipe_image_cleanup_queue
    where image_path = p_path
    for update;

    if not found
       or v_task.status <> 'processing'
       or v_task.claim_token is distinct from p_claim_token
       or v_task.sealed_at is null
       or v_task.lease_until <= clock_timestamp()
    then
        raise exception 'Invalid recipe cleanup claim'
            using errcode = '42501';
    end if;

    if not cocihub_private.is_recipe_image_orphan_candidate(
        p_path
    ) then
        raise exception 'Recipe image is protected'
            using errcode = '55000';
    end if;

    select
        id,
        owner_id,
        updated_at
    into v_object
    from storage.objects
    where bucket_id = 'recipe-images'
      and name = p_path;

    if not found then

        -- No Storage delete permission is needed when
        -- metadata is already absent.

        return false;

    end if;

    if v_object.owner_id is null
       or v_object.updated_at is null
    then
        raise exception 'Unexpected recipe image metadata'
            using errcode = '55000';
    end if;

    v_now := clock_timestamp();

    if v_task.lease_until <= v_now then
        raise exception 'Expired recipe cleanup claim'
            using errcode = '42501';
    end if;

    insert into
        cocihub_recipe_cleanup_auth.storage_permit as existing (
            singleton,
            image_path,
            claim_token,
            user_id,
            session_id,
            object_id,
            object_owner_id,
            object_updated_at,
            issued_at,
            expires_at
        )
    values (
        true,
        p_path,
        p_claim_token,
        v_worker,
        p_session_id,
        v_object.id,
        v_object.owner_id,
        v_object.updated_at,
        v_now,
        least(
            v_now + interval '45 seconds',
            v_task.lease_until
        )
    )
    on conflict (singleton)
    do update set
        image_path = excluded.image_path,
        claim_token = excluded.claim_token,
        user_id = excluded.user_id,
        session_id = excluded.session_id,
        object_id = excluded.object_id,
        object_owner_id = excluded.object_owner_id,
        object_updated_at = excluded.object_updated_at,
        issued_at = excluded.issued_at,
        expires_at = excluded.expires_at
    where existing.expires_at <= clock_timestamp();

    if not found then
        raise exception 'Another recipe cleanup permit is active'
            using errcode = '55000';
    end if;

    return true;

end;
$function$;

alter function
    cocihub_recipe_cleanup_auth.authorize_recipe_image_cleanup(
        text,uuid,uuid
    )
owner to postgres;

revoke all on function
    cocihub_recipe_cleanup_auth.authorize_recipe_image_cleanup(
        text,uuid,uuid
    )
from public, anon, authenticated, service_role,
    supabase_auth_admin, cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

-- ========================================================
-- STORAGE AUTHORIZATION PREDICATE
-- ========================================================

create function public.can_cleanup_reserved_recipe_object(
    p_bucket text,
    p_path text,
    p_object_id uuid,
    p_owner_id text,
    p_updated_at timestamptz
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $function$
begin

    if p_bucket is distinct from 'recipe-images'
       or auth.uid() is null
       or (auth.jwt()->>'role')
            is distinct from
                'cocihub_recipe_cleanup_worker'
       or p_path is null
       or p_object_id is null
       or p_owner_id is null
       or p_updated_at is null
    then
        return false;
    end if;

    return exists (
        select 1
        from cocihub_recipe_cleanup_auth.storage_permit p

        join cocihub_recipe_cleanup_auth.worker_identity i
          on i.user_id = p.user_id

        join cocihub_private.recipe_image_cleanup_queue q
          on q.image_path = p.image_path

        where p.singleton
          and i.singleton
          and i.enabled

          and p.user_id = auth.uid()
          and p.session_id::text =
                (auth.jwt()->>'session_id')

          and p.image_path = p_path
          and p.object_id = p_object_id
          and p.object_owner_id = p_owner_id
          and p.object_updated_at = p_updated_at

          and p.issued_at <= clock_timestamp()
          and p.expires_at > clock_timestamp()

          and q.status = 'processing'
          and q.claim_token = p.claim_token
          and q.sealed_at is not null
          and q.lease_until > clock_timestamp()

          and cocihub_private.is_recipe_image_orphan_candidate(
              p_path
          )
    );

end;
$function$;

alter function public.can_cleanup_reserved_recipe_object(
    text,text,uuid,text,timestamptz
)
owner to postgres;

revoke all on function
    public.can_cleanup_reserved_recipe_object(
        text,text,uuid,text,timestamptz
    )
from public, anon, authenticated, service_role,
    supabase_auth_admin, cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

grant execute on function
    public.can_cleanup_reserved_recipe_object(
        text,text,uuid,text,timestamptz
    )
to cocihub_recipe_cleanup_worker;

-- ========================================================
-- INDEPENDENT STORAGE POLICIES
-- ========================================================

create policy main_recipe_cleanup_worker_select
on storage.objects
as permissive
for select
to cocihub_recipe_cleanup_worker
using (
    bucket_id = 'recipe-images'
);

create policy main_recipe_cleanup_worker_delete
on storage.objects
as permissive
for delete
to cocihub_recipe_cleanup_worker
using (
    bucket_id = 'recipe-images'
);

create policy main_recipe_cleanup_worker_guard
on storage.objects
as restrictive
for all
to cocihub_recipe_cleanup_worker
using (
    bucket_id = 'recipe-images'

    and storage.allow_any_operation(
        array['object.delete_many'::text]
    )

    and public.can_cleanup_reserved_recipe_object(
        bucket_id,
        name,
        id,
        owner_id,
        updated_at
    )
)
with check (false);

-- Existing comment worker policies remain unchanged.
-- No worker registration or permits are created.
-- Claim and permit issuance remain owner-only.

notify pgrst, 'reload schema';
