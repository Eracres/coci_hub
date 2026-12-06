-- Audit 14: Persistent main recipe image cleanup candidates.
-- No Storage deletion permissions or automatic processing.

-- ========================================================
-- CANONICAL PATH PARSER
-- ========================================================

create function
cocihub_private.recipe_image_cleanup_recipe_id(
    p_path text
)
returns uuid
language plpgsql
immutable
strict
set search_path = ''
as $function$
begin

    if p_path !~
        '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main(-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?[.](jpg|jpeg|png|webp)$'
    then
        return null;
    end if;

    return split_part(p_path, '/', 2)::uuid;

end;
$function$;

alter function
cocihub_private.recipe_image_cleanup_recipe_id(text)
owner to postgres;

-- ========================================================
-- PRIVATE DURABLE QUEUE
-- ========================================================

create table cocihub_private.recipe_image_cleanup_queue (

    image_path text primary key,

    recipe_id uuid not null,

    reason text not null,

    first_queued_at timestamptz not null,

    last_queued_at timestamptz not null,

    not_before timestamptz not null,

    constraint recipe_image_cleanup_path_check
        check (
            cocihub_private.recipe_image_cleanup_recipe_id(
                image_path
            ) is not distinct from recipe_id
        ),

    constraint recipe_image_cleanup_reason_check
        check (
            reason in (
                'replaced',
                'detached',
                'recipe_deleted',
                'orphan_detected',
                'reservation_inactive'
            )
        ),

    constraint recipe_image_cleanup_timing_check
        check (
            last_queued_at >= first_queued_at
            and not_before >=
                last_queued_at + interval '1 hour'
        )

);

-- No cascading recipe foreign key:
-- queue entries must survive recipe deletion.

alter table cocihub_private.recipe_image_cleanup_queue
owner to postgres;

alter table cocihub_private.recipe_image_cleanup_queue
enable row level security;

revoke all on table
    cocihub_private.recipe_image_cleanup_queue
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker;

create index recipe_image_cleanup_queue_schedule_idx
on cocihub_private.recipe_image_cleanup_queue (
    not_before,
    image_path
);

-- ========================================================
-- IDEMPOTENT CANDIDATE REGISTRATION
-- ========================================================

create function cocihub_private.enqueue_recipe_image_cleanup(
    p_recipe_id uuid,
    p_path text,
    p_reason text,
    p_refresh boolean
)
returns boolean
language plpgsql
set search_path = ''
as $function$
declare
    v_now timestamptz := clock_timestamp();
begin

    if p_recipe_id is null
       or cocihub_private.recipe_image_cleanup_recipe_id(
           p_path
       ) is distinct from p_recipe_id
    then
        raise exception 'Invalid cleanup image path'
            using errcode = '22023';
    end if;

    if p_refresh is null
       or p_reason is null
       or p_reason not in (
           'replaced',
           'detached',
           'recipe_deleted',
           'orphan_detected',
           'reservation_inactive'
       )
    then
        raise exception 'Invalid cleanup candidate parameters'
            using errcode = '22023';
    end if;

    insert into
        cocihub_private.recipe_image_cleanup_queue as q (
            image_path,
            recipe_id,
            reason,
            first_queued_at,
            last_queued_at,
            not_before
        )
    values (
        p_path,
        p_recipe_id,
        p_reason,
        v_now,
        v_now,
        v_now + interval '1 hour'
    )
    on conflict (image_path)
    do update set
        reason = excluded.reason,
        last_queued_at = greatest(
            q.last_queued_at,
            excluded.last_queued_at
        ),
        not_before = greatest(
            q.not_before,
            excluded.not_before
        )
    where p_refresh;

    return found;

end;
$function$;

-- ========================================================
-- TRANSACTIONAL RECIPE LIFECYCLE TRIGGER
-- ========================================================

create function cocihub_private.queue_retired_recipe_image()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_reason text;
begin

    if tg_op = 'DELETE' then

        v_reason := 'recipe_deleted';

    elsif new.image_path is not distinct from old.image_path then

        return new;

    elsif new.image_path is null then

        v_reason := 'detached';

    else

        v_reason := 'replaced';

    end if;

    -- Do not enqueue malformed legacy paths.
    -- They must be reviewed separately, never auto-deleted.

    if old.image_path is not null
       and cocihub_private.recipe_image_cleanup_recipe_id(
           old.image_path
       ) = old.id
    then

        perform cocihub_private.enqueue_recipe_image_cleanup(
            old.id,
            old.image_path,
            v_reason,
            true
        );

    end if;

    if tg_op = 'DELETE' then
        return old;
    end if;

    return new;

end;
$function$;

create trigger recipes_queue_retired_image
after update or delete
on public.recipes
for each row
execute function
    cocihub_private.queue_retired_recipe_image();

-- ========================================================
-- DISCOVERY ELIGIBILITY
-- NOT A STORAGE DELETION AUTHORIZATION
-- ========================================================

create function
cocihub_private.is_recipe_image_orphan_candidate(
    p_path text
)
returns boolean
language plpgsql
volatile
set search_path = ''
as $function$
begin

    if cocihub_private.recipe_image_cleanup_recipe_id(
        p_path
    ) is null then
        return false;
    end if;

    return

        not exists (
            select 1
            from public.recipes
            where image_path = p_path
        )

        and not exists (
            select 1
            from public.recipe_steps
            where image_path = p_path
        )

        and not exists (
            select 1
            from cocihub_private.recipe_image_upload_reservations
            where image_path = p_path
              and state = 'reserved'
              and expires_at > clock_timestamp()
        );

end;
$function$;

-- ========================================================
-- BOUNDED RECONCILIATION
-- ========================================================

create function
cocihub_private.reconcile_recipe_image_cleanup(
    p_after_path text default null,
    p_limit integer default 100
)
returns jsonb
language plpgsql
set search_path = ''
as $function$
declare
    v_object record;
    v_recipe_id uuid;
    v_reason text;
    v_scanned integer := 0;
    v_queued integer := 0;
    v_protected integer := 0;
    v_noncanonical integer := 0;
    v_existing integer := 0;
    v_last_path text;
    v_has_more boolean := false;
begin

    if p_limit is null
       or p_limit not between 1 and 100
    then
        raise exception 'Invalid cleanup reconciliation limit'
            using errcode = '22023';
    end if;

    for v_object in

        select o.name
        from storage.objects o
        where o.bucket_id = 'recipe-images'
          and o.name is not null
          and (
              p_after_path is null
              or o.name collate "C" >
                  p_after_path collate "C"
          )
        order by o.name collate "C"
        limit p_limit + 1

    loop

        if v_scanned = p_limit then
            v_has_more := true;
            exit;
        end if;

        v_scanned := v_scanned + 1;
        v_last_path := v_object.name;

        v_recipe_id :=
            cocihub_private.recipe_image_cleanup_recipe_id(
                v_object.name
            );

        if v_recipe_id is null then

            v_noncanonical := v_noncanonical + 1;
            continue;

        end if;

        if not
            cocihub_private.is_recipe_image_orphan_candidate(
                v_object.name
            )
        then

            v_protected := v_protected + 1;
            continue;

        end if;

        v_reason := 'orphan_detected';

        if exists (
            select 1
            from cocihub_private.recipe_image_upload_reservations
            where image_path = v_object.name
              and (
                  state = 'cancelled'
                  or (
                      state = 'reserved'
                      and expires_at <= clock_timestamp()
                  )
              )
        ) then
            v_reason := 'reservation_inactive';
        end if;

        if cocihub_private.enqueue_recipe_image_cleanup(
            v_recipe_id,
            v_object.name,
            v_reason,
            false
        ) then

            v_queued := v_queued + 1;

        else

            v_existing := v_existing + 1;

        end if;

    end loop;

    return jsonb_build_object(
        'scanned', v_scanned,
        'queued', v_queued,
        'alreadyQueued', v_existing,
        'protected', v_protected,
        'noncanonical', v_noncanonical,
        'hasMore', v_has_more,
        'nextCursor',
            case
                when v_has_more then v_last_path
                else null
            end
    );

end;
$function$;

-- ========================================================
-- PRIVATE EXECUTION ONLY
-- ========================================================

alter function
    cocihub_private.enqueue_recipe_image_cleanup(
        uuid,text,text,boolean
    )
owner to postgres;

alter function
    cocihub_private.queue_retired_recipe_image()
owner to postgres;

alter function
    cocihub_private.is_recipe_image_orphan_candidate(text)
owner to postgres;

alter function
    cocihub_private.reconcile_recipe_image_cleanup(text,integer)
owner to postgres;

revoke all on function
    cocihub_private.recipe_image_cleanup_recipe_id(text),
    cocihub_private.enqueue_recipe_image_cleanup(
        uuid,text,text,boolean
    ),
    cocihub_private.queue_retired_recipe_image(),
    cocihub_private.is_recipe_image_orphan_candidate(text),
    cocihub_private.reconcile_recipe_image_cleanup(text,integer)
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker;

-- No public RPC, worker permissions, Storage mutations,
-- deletion policies or automatic scheduler are introduced.
