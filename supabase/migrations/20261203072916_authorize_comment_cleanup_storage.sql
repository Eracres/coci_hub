-- CociHub - Phase H.2
-- Session-bound Storage deletion authorization.
-- Processing remains globally disabled.

-- =========================================================
-- 1. VERIFY SECURITY BASELINE
-- =========================================================

do $migration$
begin
  perform set_config('lock_timeout', '5s', true);

  if not exists (
    select 1
    from pg_constraint
    where conrelid =
      'cocihub_cleanup_auth.worker_identity'::regclass
      and conname = 'cleanup_processing_not_released'
      and convalidated
  ) then
    raise exception 'Processing lock unavailable';
  end if;

  if exists (
    select 1
    from cocihub_cleanup_auth.worker_identity
    where processing_enabled
  ) then
    raise exception 'Processing must remain disabled';
  end if;

  if (
    select count(*)
    from pg_policies
    where schemaname = 'storage'
      and permissive = 'RESTRICTIVE'
      and policyname in (
        'comment_images_block_direct_delete',
        'comment_images_block_direct_update',
        'comment_images_protect_bucket_delete',
        'comment_images_protect_bucket_update'
      )
  ) <> 4 then
    raise exception 'Phase H.1 protections unavailable';
  end if;

  if not exists (
    select 1
    from pg_roles
    where rolname = 'cocihub_cleanup_worker'
      and not rolbypassrls
      and not rolsuper
      and not rolinherit
      and not rolcanlogin
  ) then
    raise exception 'Unexpected worker role configuration';
  end if;

  if has_table_privilege(
    'cocihub_cleanup_worker',
    'storage.objects',
    'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'
  ) then
    raise exception 'Unexpected existing Storage privileges';
  end if;

  if pg_has_role(
    'authenticated',
    'cocihub_cleanup_worker',
    'MEMBER'
  )
  or pg_has_role(
    'anon',
    'cocihub_cleanup_worker',
    'MEMBER'
  ) then
    raise exception 'Unexpected worker role membership';
  end if;
end;
$migration$;

-- =========================================================
-- 2. PRIVATE TEMPORARY AUTHORIZATION
-- =========================================================

create table cocihub_cleanup_auth.storage_permit (
  singleton boolean primary key
    default true check (singleton),

  user_id uuid not null,
  session_id uuid not null,
  path text not null,
  lease_token uuid not null,

  storage_object_id uuid,
  object_updated_at timestamptz,

  issued_at timestamptz not null,
  expires_at timestamptz not null,

  constraint cleanup_permit_duration_check
    check (
      expires_at > issued_at
      and expires_at <= issued_at + interval '45 seconds'
    ),

  constraint cleanup_permit_object_check
    check (
      (storage_object_id is null)
      = (object_updated_at is null)
    )
);

alter table cocihub_cleanup_auth.storage_permit
owner to postgres;

alter table cocihub_cleanup_auth.storage_permit
enable row level security;

revoke all on table
  cocihub_cleanup_auth.storage_permit
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker,
     supabase_auth_admin;

-- =========================================================
-- 3. AUTHORIZE EXACT OBJECT AND AUTHENTICATED SESSION
-- =========================================================

create or replace function
  public.worker_authorize_comment_image_cleanup(
    p_path text,
    p_lease_token uuid
  )
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_session text;
  v_task cocihub_private.comment_image_cleanup_queue%rowtype;
  v_object storage.objects%rowtype;
  v_now timestamptz;
  v_expires timestamptz;
begin
  perform
    cocihub_cleanup_auth.assert_cleanup_worker_processing();

  v_session := auth.jwt() ->> 'session_id';

  if v_session is null
    or v_session !~
      '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  then
    raise exception 'Invalid cleanup session'
      using errcode = '42501';
  end if;

  -- Existing authorization locks path and queue row.
  if public.authorize_comment_image_cleanup(
    p_path, p_lease_token
  ) is not true then
    return false;
  end if;

  select q.* into strict v_task
  from cocihub_private.comment_image_cleanup_queue q
  where q.path = p_path
    and q.status = 'processing'
    and q.lease_token = p_lease_token;

  -- Observe metadata only. Never modify storage.objects.

  select o.* into v_object
  from storage.objects o
  where o.bucket_id = 'recipe-comment-images'
    and o.name = p_path;

  if found then
    if v_object.owner_id
        is distinct from v_task.author_id::text
      or v_object.updated_at is null
    then
      raise exception 'Cleanup object requires manual review'
        using errcode = '42501';
    end if;
  end if;

  v_now := clock_timestamp();

  v_expires := least(
    v_task.lease_expires_at,
    v_now + interval '45 seconds'
  );

  if v_expires <= v_now then
    raise exception 'Cleanup lease expired'
      using errcode = '55000';
  end if;

  -- Only one outstanding permit for the dedicated identity.
  -- Do not overwrite another valid authorization.

  insert into cocihub_cleanup_auth.storage_permit as existing (
    singleton,
    user_id,
    session_id,
    path,
    lease_token,
    storage_object_id,
    object_updated_at,
    issued_at,
    expires_at
  )
  values (
    true,
    auth.uid(),
    v_session::uuid,
    p_path,
    p_lease_token,
    v_object.id,
    v_object.updated_at,
    v_now,
    v_expires
  )
  on conflict (singleton)
  do update set
    user_id = excluded.user_id,
    session_id = excluded.session_id,
    path = excluded.path,
    lease_token = excluded.lease_token,
    storage_object_id = excluded.storage_object_id,
    object_updated_at = excluded.object_updated_at,
    issued_at = excluded.issued_at,
    expires_at = excluded.expires_at

  where existing.expires_at <= clock_timestamp()

    or (
      existing.user_id = excluded.user_id
      and existing.session_id = excluded.session_id
      and existing.path = excluded.path
      and existing.lease_token = excluded.lease_token
    )

    or not exists (
      select 1
      from cocihub_private.comment_image_cleanup_queue q
      where q.path = existing.path
        and q.status = 'processing'
        and q.lease_token = existing.lease_token
        and q.lease_expires_at > clock_timestamp()
    );

  if not found then
    raise exception 'Another cleanup authorization is active'
      using errcode = '55000';
  end if;

  return true;
end;
$function$;

alter function
  public.worker_authorize_comment_image_cleanup(text, uuid)
owner to postgres;

revoke all on function
  public.worker_authorize_comment_image_cleanup(text, uuid)
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant execute on function
  public.worker_authorize_comment_image_cleanup(text, uuid)
to cocihub_cleanup_worker;

-- =========================================================
-- 4. READ-ONLY STORAGE AUTHORIZATION PREDICATE
-- =========================================================

create function public.can_cleanup_comment_storage_object(
  p_bucket text,
  p_path text,
  p_object_id uuid,
  p_owner_id text,
  p_updated_at timestamptz
)
returns boolean
language sql
volatile
security definer
set search_path = ''
as $function$
  select coalesce(

    p_bucket = 'recipe-comment-images'

    and p_object_id is not null

    and p_updated_at is not null

    and auth.uid() is not null

    and (auth.jwt() ->> 'role')
      = 'cocihub_cleanup_worker'

    and exists (
      select 1

      from cocihub_cleanup_auth.storage_permit a

      join cocihub_cleanup_auth.worker_identity i
        on i.user_id = a.user_id

      join cocihub_private.comment_image_cleanup_queue q
        on q.path = a.path

      where a.singleton

        and i.enabled
        and i.processing_enabled

        and a.user_id = auth.uid()

        and a.session_id::text
          = (auth.jwt() ->> 'session_id')

        and a.path = p_path

        and a.storage_object_id = p_object_id

        and a.object_updated_at = p_updated_at

        and a.expires_at > clock_timestamp()

        and q.status = 'processing'

        and q.lease_token = a.lease_token

        and q.lease_expires_at > clock_timestamp()

        and p_owner_id = q.author_id::text

        and cocihub_private.is_comment_image_path(
          q.path, q.author_id, q.comment_id
        ) is true

        and exists (
          select 1
          from cocihub_private.comment_image_upload_cutover
          where singleton
            and legacy_signed_not_before
              <= clock_timestamp()
        )

        and not exists (
          select 1
          from public.recipe_comments c
          where p_path = any(c.image_paths)
        )

        and not exists (
          select 1
          from
            cocihub_private.comment_publication_reservations r
          where p_path = any(r.image_paths)
            and r.expires_at > clock_timestamp()
        )

        and not exists (
          select 1
          from
            cocihub_private.comment_edit_image_reservations e
          where e.path = p_path
            and e.consumed_at is null
            and e.expires_at > clock_timestamp()
        )
    ),

    false
  );
$function$;

alter function public.can_cleanup_comment_storage_object(
  text, text, uuid, text, timestamptz
)
owner to postgres;

revoke all on function
  public.can_cleanup_comment_storage_object(
    text, text, uuid, text, timestamptz
  )
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

grant execute on function
  public.can_cleanup_comment_storage_object(
    text, text, uuid, text, timestamptz
  )
to cocihub_cleanup_worker;

-- =========================================================
-- 5. REMOVE OBSOLETE ORDINARY DELETE POLICIES
-- =========================================================

drop policy "Admins can delete recipe comment images"
on storage.objects;

drop policy "Users can delete own recipe comment images"
on storage.objects;

-- Only the dedicated role may pass this barrier.
-- Its independent restrictive guard below still applies.

alter policy comment_images_block_direct_delete
on storage.objects
using (
  bucket_id <> 'recipe-comment-images'
  or current_user = 'cocihub_cleanup_worker'
);

-- =========================================================
-- 6. NARROW WORKER STORAGE PERMISSIONS
-- =========================================================

grant usage on schema storage
to cocihub_cleanup_worker;

grant select, delete on table storage.objects
to cocihub_cleanup_worker;

create policy comment_cleanup_worker_select
on storage.objects
as permissive
for select
to cocihub_cleanup_worker
using (
  bucket_id = 'recipe-comment-images'
);

create policy comment_cleanup_worker_delete
on storage.objects
as permissive
for delete
to cocihub_cleanup_worker
using (
  bucket_id = 'recipe-comment-images'
);

-- Deny every other bucket and every other Storage operation.
-- Restrict metadata access to the exact authorized object.

create policy comment_cleanup_worker_guard
on storage.objects
as restrictive
for all
to cocihub_cleanup_worker
using (
  bucket_id = 'recipe-comment-images'

  and storage.allow_any_operation(
    array['object.delete_many']::text[]
  )

  and public.can_cleanup_comment_storage_object(
    bucket_id,
    name,
    id,
    owner_id,
    updated_at
  )
)
with check (false);

-- =========================================================
-- 7. FINAL SECURITY ASSERTIONS
-- =========================================================

do $migration$
begin
  if has_table_privilege(
    'cocihub_cleanup_worker',
    'storage.objects',
    'INSERT,UPDATE,TRUNCATE'
  ) then
    raise exception 'Unexpected worker mutation privilege';
  end if;

  if has_table_privilege(
    'cocihub_cleanup_worker',
    'storage.buckets',
    'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'
  ) then
    raise exception 'Unexpected worker bucket privilege';
  end if;

  if exists (
    select 1
    from cocihub_cleanup_auth.worker_identity
    where processing_enabled
  ) then
    raise exception 'Processing must remain locked';
  end if;
end;
$migration$;

comment on table cocihub_cleanup_auth.storage_permit
is 'Single short-lived cleanup authorization bound to
the authenticated session, current lease and exact
Storage object identity. Never grants general deletion.';

-- The existing hard processing lock remains installed.
-- No activation, scheduler or physical Storage deletion.
-- No grants to ordinary users or the protected reader.
-- No direct Storage metadata DML.

notify pgrst, 'reload schema';
