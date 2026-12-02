-- CociHub - Phase C.3
-- Cleanup authorization and guarded completion.
-- No worker grants or physical Storage operations.

do $migration$
begin
  if to_regclass(
    'cocihub_private.comment_image_path_guards'
  ) is null
  or to_regclass(
    'cocihub_private.comment_edit_image_reservations'
  ) is null
  or to_regclass(
    'cocihub_private.comment_image_upload_cutover'
  ) is null then
    raise exception 'Phase C prerequisites unavailable';
  end if;
end;
$migration$;

create function public.authorize_comment_image_cleanup(
  p_path text,
  p_lease_token uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_task cocihub_private.comment_image_cleanup_queue%rowtype;
begin
  if p_path is null or p_lease_token is null then
    raise exception 'Invalid cleanup parameters'
      using errcode = '22023';
  end if;

  -- Lock an existing coordination key before the queue row.
  perform 1
  from cocihub_private.comment_image_path_guards
  where path = p_path
  for update;

  if not found then
    raise exception 'Cleanup path guard unavailable'
      using errcode = '55000';
  end if;

  select q.* into v_task
  from cocihub_private.comment_image_cleanup_queue q
  where q.path = p_path
  for update;

  if not found
    or v_task.status <> 'processing'
    or v_task.lease_token is distinct from p_lease_token
    or v_task.lease_expires_at <= clock_timestamp()
  then
    raise exception 'Cleanup reservation invalid or expired'
      using errcode = '55000';
  end if;

  if cocihub_private.is_comment_image_path(
    v_task.path, v_task.author_id, v_task.comment_id
  ) is not true then
    raise exception 'Invalid cleanup image path'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from cocihub_private.comment_image_upload_cutover
    where singleton
      and legacy_signed_not_before <= clock_timestamp()
  ) then
    raise exception 'Legacy upload quarantine is active'
      using errcode = 'PZC06';
  end if;

  if exists (
    select 1
    from public.recipe_comments c
    where p_path = any(c.image_paths)
  ) then
    raise exception 'Comment image is still attached'
      using errcode = 'PZC02';
  end if;

  if exists (
    select 1
    from cocihub_private.comment_publication_reservations r
    where p_path = any(r.image_paths)
      and r.expires_at > clock_timestamp()
  ) then
    raise exception 'Comment image has an active reservation'
      using errcode = 'PZC03';
  end if;

  if exists (
    select 1
    from cocihub_private.comment_edit_image_reservations e
    where e.path = p_path
      and e.consumed_at is null
      and e.expires_at > clock_timestamp()
  ) then
    raise exception 'Comment image has an active edit reservation'
      using errcode = 'PZC04';
  end if;

  -- Recheck expiration after all validations.
  if v_task.lease_expires_at <= clock_timestamp() then
    raise exception 'Cleanup reservation invalid or expired'
      using errcode = '55000';
  end if;

  return true;
end;
$function$;

alter function public.authorize_comment_image_cleanup(text, uuid)
owner to postgres;

revoke all on function
  public.authorize_comment_image_cleanup(text, uuid)
from public, anon, authenticated,
     service_role, cocihub_image_reader;


-- Harden the existing completion RPC.
create or replace function public.complete_comment_image_cleanup(
  p_path text,
  p_lease_token uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz;
begin
  perform public.authorize_comment_image_cleanup(
    p_path, p_lease_token
  );

  -- Metadata verification is necessary, but does not replace
  -- verification of the actual Storage API result.
  if exists (
    select 1
    from storage.objects o
    where o.bucket_id = 'recipe-comment-images'
      and o.name = p_path
  ) then
    raise exception 'Cleanup Storage object still present'
      using errcode = 'PZC07';
  end if;

  v_now := clock_timestamp();

  update cocihub_private.comment_image_cleanup_queue
  set
    status = 'completed',
    completed_at = v_now,
    lease_token = null,
    lease_expires_at = null,
    last_error_code = null
  where path = p_path
    and status = 'processing'
    and lease_token = p_lease_token
    and lease_expires_at > v_now;

  if not found then
    raise exception 'Cleanup reservation invalid or expired'
      using errcode = '55000';
  end if;
end;
$function$;

alter function public.complete_comment_image_cleanup(text, uuid)
owner to postgres;

revoke all on function
  public.complete_comment_image_cleanup(text, uuid)
from public, anon, authenticated,
     service_role, cocihub_image_reader;

comment on function
  public.authorize_comment_image_cleanup(text, uuid)
is 'Owner-only processing preflight. Does not grant Storage deletion
permissions or maintain a lock across external HTTP requests.';

-- Worker activation remains forbidden until the remaining
-- Storage, reconciliation and direct-deletion tests pass.
