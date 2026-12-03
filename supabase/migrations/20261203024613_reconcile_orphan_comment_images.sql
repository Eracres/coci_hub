-- CociHub - Phase F
-- Bounded community image reconciliation.
-- No physical Storage deletion or worker activation.

-- =========================================================
-- 1. PRECONDITIONS
-- =========================================================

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
  ) is null
  or to_regclass(
    'cocihub_cleanup_auth.worker_identity'
  ) is null
  then
    raise exception 'Reconciliation prerequisites unavailable';
  end if;

  if exists (
    select 1
    from cocihub_cleanup_auth.worker_identity
    where processing_enabled
  ) then
    raise exception 'Cleanup processing must remain disabled';
  end if;
end;
$migration$;

-- =========================================================
-- 2. REOPENING HISTORY
-- =========================================================

create table cocihub_private.comment_image_reconciliation_history (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  storage_object_id uuid not null,
  previous_task jsonb not null,
  reopened_at timestamptz not null default clock_timestamp(),

  constraint reconciliation_previous_completed
    check (
      (previous_task ->> 'status')
        is not distinct from 'completed'
    )
);

alter table
  cocihub_private.comment_image_reconciliation_history
owner to postgres;

alter table
  cocihub_private.comment_image_reconciliation_history
enable row level security;

revoke all on table
  cocihub_private.comment_image_reconciliation_history
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

create index comment_image_reconciliation_history_path_idx
on cocihub_private.comment_image_reconciliation_history (
  path, reopened_at
);

-- =========================================================
-- 3. CLASSIFY ONE CANDIDATE
-- =========================================================

create function
  cocihub_private.classify_comment_image_reconciliation(
    p_path text,
    p_owner_id text,
    p_created_at timestamptz,
    p_updated_at timestamptz
  )
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz := clock_timestamp();
  v_author uuid;
  v_comment uuid;
  v_status text;
begin
  -- Reject malformed paths before casting UUIDs.

  if p_path is null
    or p_path !~ (
      '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-' ||
      '[0-9a-f]{4}-[0-9a-f]{12}/' ||
      '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-' ||
      '[0-9a-f]{4}-[0-9a-f]{12}/' ||
      '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-' ||
      '[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'
    )
  then
    return 'invalid_path_review';
  end if;

  v_author := split_part(p_path, '/', 1)::uuid;
  v_comment := split_part(p_path, '/', 2)::uuid;

  if cocihub_private.is_comment_image_path(
    p_path, v_author, v_comment
  ) is not true then
    return 'invalid_path_review';
  end if;

  -- Protect every attached reference, including hidden comments.

  if exists (
    select 1
    from public.recipe_comments c
    where p_path = any(c.image_paths)
  ) then
    return 'attached';
  end if;

  if exists (
    select 1
    from cocihub_private.comment_publication_reservations r
    where p_path = any(r.image_paths)
      and r.expires_at > v_now
  ) then
    return 'active_publication';
  end if;

  if exists (
    select 1
    from cocihub_private.comment_edit_image_reservations e
    where e.path = p_path
      and e.consumed_at is null
      and e.expires_at > v_now
  ) then
    return 'active_edit';
  end if;

  -- Unknown or inconsistent ownership requires review.

  if p_owner_id is distinct from v_author::text then
    return 'ownership_review';
  end if;

  if not exists (
    select 1
    from cocihub_private.comment_image_upload_cutover
    where singleton
      and legacy_signed_not_before <= v_now
  ) then
    return 'legacy_quarantine';
  end if;

  -- Do not infer safety from an incomplete timestamp.

  if p_created_at is null or p_updated_at is null then
    return 'timestamp_review';
  end if;

  if greatest(p_created_at, p_updated_at)
      > v_now - interval '1 hour'
  then
    return 'upload_grace';
  end if;

  -- Allow additional time for recently expired reservations.

  if exists (
    select 1
    from cocihub_private.comment_publication_reservations r
    where p_path = any(r.image_paths)
      and r.expires_at > v_now - interval '1 hour'
  )
  or exists (
    select 1
    from cocihub_private.comment_edit_image_reservations e
    where e.path = p_path
      and e.consumed_at is null
      and e.expires_at > v_now - interval '1 hour'
  ) then
    return 'reservation_grace';
  end if;

  select q.status into v_status
  from cocihub_private.comment_image_cleanup_queue q
  where q.path = p_path;

  if not found then
    return 'eligible_new';
  end if;

  case v_status
    when 'pending' then
      return 'already_queued';

    when 'processing' then
      return 'already_queued';

    when 'completed' then
      return 'eligible_reopen';

    when 'failed' then
      return 'failed_review';

    else
      return 'state_review';
  end case;
end;
$function$;

alter function
  cocihub_private.classify_comment_image_reconciliation(
    text, text, timestamptz, timestamptz
  )
owner to postgres;

revoke all on function
  cocihub_private.classify_comment_image_reconciliation(
    text, text, timestamptz, timestamptz
  )
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

-- =========================================================
-- 4. BOUNDED RECONCILIATION
-- =========================================================

create function cocihub_private.reconcile_comment_images(
  p_after uuid default null,
  p_limit integer default 50,
  p_apply boolean default false
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_object storage.objects%rowtype;
  v_current storage.objects%rowtype;

  v_task
    cocihub_private.comment_image_cleanup_queue%rowtype;

  v_state text;
  v_next uuid;
  v_scanned integer := 0;
  v_counts jsonb := '{}'::jsonb;
begin
  if p_limit is null
    or p_limit < 1
    or p_limit > 100
    or p_apply is null
  then
    raise exception 'Invalid reconciliation parameters'
      using errcode = '22023';
  end if;

  if p_apply
    and current_setting('transaction_isolation')
      <> 'read committed'
  then
    raise exception 'Read committed isolation required'
      using errcode = '25000';
  end if;

  -- Select a bounded page by immutable object ID.
  -- Process paths in canonical order to reduce deadlocks.

  for v_object in
    select page.*
    from (
      select o.*
      from storage.objects o
      where o.bucket_id = 'recipe-comment-images'
        and (p_after is null or o.id > p_after)
      order by o.id
      limit p_limit
    ) page
    order by page.name collate "C", page.id
  loop
    v_scanned := v_scanned + 1;

    if v_next is null or v_object.id > v_next then
      v_next := v_object.id;
    end if;

    v_state :=
      cocihub_private.classify_comment_image_reconciliation(
        v_object.name,
        v_object.owner_id,
        v_object.created_at,
        v_object.updated_at
      );

    if p_apply
      and v_state in ('eligible_new', 'eligible_reopen')
    then
      -- Coordinate with comment association and reservations.

      perform cocihub_private.lock_comment_image_paths(
        array[v_object.name]
      );

      -- Re-read actual Storage metadata after the path lock.
      -- Do not modify storage.objects.

      select o.* into v_current
      from storage.objects o
      where o.id = v_object.id
        and o.bucket_id = 'recipe-comment-images'
        and o.name = v_object.name;

      if not found then
        v_state := 'object_changed';
      else
        -- Maintain path -> queue lock order.

        perform 1
        from cocihub_private.comment_image_cleanup_queue q
        where q.path = v_current.name
        for update;

        v_state :=
          cocihub_private.classify_comment_image_reconciliation(
            v_current.name,
            v_current.owner_id,
            v_current.created_at,
            v_current.updated_at
          );

        if v_state = 'eligible_new' then

          insert into
            cocihub_private.comment_image_cleanup_queue (
              path, author_id, comment_id
            )
          values (
            v_current.name,
            split_part(v_current.name, '/', 1)::uuid,
            split_part(v_current.name, '/', 2)::uuid
          )
          on conflict (path) do nothing;

          if found then
            v_state := 'enqueued';
          else
            v_state := 'already_queued';
          end if;

        elsif v_state = 'eligible_reopen' then

          select q.* into strict v_task
          from cocihub_private.comment_image_cleanup_queue q
          where q.path = v_current.name
            and q.status = 'completed'
          for update;

          -- Preserve the previous completed generation.

          insert into
            cocihub_private.comment_image_reconciliation_history (
              path,
              storage_object_id,
              previous_task
            )
          values (
            v_task.path,
            v_current.id,
            to_jsonb(v_task)
          );

          update cocihub_private.comment_image_cleanup_queue
          set
            status = 'pending',
            attempt_count = 0,
            lease_token = null,
            lease_expires_at = null,
            completed_at = null,
            last_error_code = null,
            next_attempt_at = clock_timestamp()
          where path = v_task.path
            and status = 'completed';

          if not found then
            raise exception 'Unexpected reconciliation state'
              using errcode = '55000';
          end if;

          v_state := 'reopened';

        end if;
      end if;
    end if;

    v_counts := jsonb_set(
      v_counts,
      array[v_state],
      to_jsonb(
        coalesce((v_counts ->> v_state)::integer, 0) + 1
      ),
      true
    );

  end loop;

  return jsonb_build_object(
    'mode', case when p_apply then 'apply' else 'dry_run' end,
    'scanned', v_scanned,
    'limit', p_limit,
    'counts', v_counts,
    'next_cursor',
      case when v_scanned = p_limit then v_next else null end
  );
end;
$function$;

alter function
  cocihub_private.reconcile_comment_images(uuid, integer, boolean)
owner to postgres;

revoke all on function
  cocihub_private.reconcile_comment_images(uuid, integer, boolean)
from public, anon, authenticated,
     service_role, cocihub_image_reader,
     cocihub_cleanup_worker;

-- =========================================================
-- 5. DOCUMENTATION AND SAFETY
-- =========================================================

comment on function
  cocihub_private.reconcile_comment_images(uuid, integer, boolean)
is 'Owner-only bounded reconciliation of community image metadata.
Dry run performs no writes. Apply mode queues eligible paths or
reopens completed tasks while retaining their previous state.
Never performs physical Storage deletion.';

comment on table
  cocihub_private.comment_image_reconciliation_history
is 'Historical completed queue generations preserved when
a retired image path reappears in Storage metadata.';

-- Failed tasks require explicit manual review.
-- No worker grants, scheduler or activation changes.
-- No INSERT, UPDATE or DELETE against storage.objects.
