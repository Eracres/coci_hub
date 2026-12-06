-- Audit 14: Owner-only recipe image cleanup processing.
-- No physical Storage deletion permissions.
-- Legacy reusable paths are excluded from processing.

alter table cocihub_private.recipe_image_cleanup_queue
    add column status text not null default 'pending',
    add column attempt_count integer not null default 0,
    add column sealed_at timestamptz,
    add column claim_token uuid,
    add column lease_until timestamptz,
    add column completed_at timestamptz,
    add column last_error text;

alter table cocihub_private.recipe_image_cleanup_queue

    add constraint recipe_image_cleanup_status_check
        check (
            status in (
                'pending',
                'processing',
                'completed',
                'failed'
            )
        ),

    add constraint recipe_image_cleanup_attempts_check
        check (attempt_count between 0 and 5),

    add constraint recipe_image_cleanup_claim_check
        check (
            (
                status = 'processing'
                and claim_token is not null
                and lease_until is not null
            )
            or (
                status <> 'processing'
                and claim_token is null
                and lease_until is null
            )
        ),

    add constraint recipe_image_cleanup_completion_check
        check (
            (status = 'completed')
            =
            (completed_at is not null)
        ),

    add constraint recipe_image_cleanup_seal_check
        check (
            (
                status = 'pending'
                and attempt_count = 0
            )
            or sealed_at is not null
        ),

    add constraint recipe_image_cleanup_sealed_path_check
        check (
            sealed_at is null
            or split_part(image_path, '/', 3) like 'main-%'
        );

create index recipe_image_cleanup_processing_idx
on cocihub_private.recipe_image_cleanup_queue (
    status, not_before, image_path
);

-- ========================================================
-- PATH-LEVEL TRANSACTION COORDINATION
-- ========================================================

create function
cocihub_private.lock_recipe_image_cleanup_path(
    p_path text
)
returns void
language plpgsql
volatile
set search_path = ''
as $function$
begin

    if current_setting('transaction_isolation')
        <> 'read committed'
    then
        raise exception 'Recipe image coordination requires read committed'
            using errcode = '25000';
    end if;

    perform pg_advisory_xact_lock(
        hashtextextended(
            'cocihub:main-image-cleanup:' || p_path,
            0
        )
    );

end;
$function$;

-- Prevent future references to permanently sealed paths.
-- Applies to recipe images and step image references.

create function
cocihub_private.reject_sealed_recipe_image()
returns trigger
language plpgsql
volatile
security definer
set search_path = ''
as $function$
begin

    if new.image_path is null then
        return new;
    end if;

    if tg_op = 'UPDATE' then

        if new.image_path is not distinct from old.image_path then
            return new;
        end if;

    end if;

    if cocihub_private.recipe_image_cleanup_recipe_id(
        new.image_path
    ) is null

    or split_part(new.image_path, '/', 3)
        not like 'main-%'
    then
        return new;
    end if;

    perform cocihub_private.lock_recipe_image_cleanup_path(
        new.image_path
    );

    if exists (
        select 1
        from cocihub_private.recipe_image_cleanup_queue
        where image_path = new.image_path
          and sealed_at is not null
    ) then
        raise exception 'Recipe image path retired permanently'
            using errcode = '22023';
    end if;

    return new;

end;
$function$;

create trigger a00_recipes_reject_sealed_image
before insert or update of image_path
on public.recipes
for each row
execute function
    cocihub_private.reject_sealed_recipe_image();

create trigger a00_recipe_steps_reject_sealed_image
before insert or update of image_path
on public.recipe_steps
for each row
execute function
    cocihub_private.reject_sealed_recipe_image();

-- Prevent new upload authorization for sealed paths.
-- Preserve the existing function, permissions and checks.

do $patch$
declare

    v_source text;

    v_anchor constant text :=
        'and q.expected_revision = r.image_revision';

    v_replacement constant text :=
        'and q.expected_revision = r.image_revision
          and not exists (
              select 1
              from cocihub_private.recipe_image_cleanup_queue c
              where c.image_path = q.image_path
                and c.sealed_at is not null
          )';

begin

    v_source := pg_get_functiondef(
        'public.can_upload_reserved_recipe_image(text)'::regprocedure
    );

    if length(v_source) -
       length(replace(v_source, v_anchor, ''))
       <> length(v_anchor)
    then
        raise exception 'Unexpected upload authorization source';
    end if;

    execute replace(
        v_source,
        v_anchor,
        v_replacement
    );

end;
$patch$;

-- ========================================================
-- RETRY SCHEDULE
-- ========================================================

create function
cocihub_private.recipe_image_cleanup_retry_delay(
    p_attempt integer
)
returns interval
language sql
immutable
strict
set search_path = ''
as $function$
    select case p_attempt
        when 1 then interval '1 minute'
        when 2 then interval '5 minutes'
        when 3 then interval '15 minutes'
        else interval '60 minutes'
    end;
$function$;

-- ========================================================
-- SCOPED OWNER-ONLY CLAIM
-- ========================================================

create function cocihub_private.claim_recipe_image_cleanup(
    p_path text
)
returns jsonb
language plpgsql
volatile
set search_path = ''
as $function$
declare

    v_task
        cocihub_private.recipe_image_cleanup_queue%rowtype;

    v_now timestamptz;
    v_token uuid;

begin

    -- Legacy paths remain compatible with the old editor.
    -- They cannot enter the new processing lifecycle.

    if cocihub_private.recipe_image_cleanup_recipe_id(
        p_path
    ) is null

    or split_part(p_path, '/', 3)
        not like 'main-%'
    then
        return null;
    end if;

    perform cocihub_private.lock_recipe_image_cleanup_path(
        p_path
    );

    select *
    into v_task
    from cocihub_private.recipe_image_cleanup_queue
    where image_path = p_path
    for update;

    if not found then
        return null;
    end if;

    v_now := clock_timestamp();

    if not cocihub_private.is_recipe_image_orphan_candidate(
        p_path
    ) then
        return null;
    end if;

    -- A completed path may reappear after an interrupted
    -- or late upload. Preserve its permanent seal and
    -- restart the grace period.

    if v_task.status = 'completed' then

        if exists (
            select 1
            from storage.objects
            where bucket_id = 'recipe-images'
              and name = p_path
        ) then

            update cocihub_private.recipe_image_cleanup_queue
            set
                status = 'pending',
                attempt_count = 0,
                completed_at = null,
                last_error = null,
                last_queued_at = greatest(
                    last_queued_at, v_now
                ),
                not_before = greatest(
                    not_before,
                    last_queued_at + interval '1 hour',
                    v_now + interval '1 hour'
                )
            where image_path = p_path;

        end if;

        return null;

    end if;

    if v_task.status = 'failed' then
        return null;
    end if;

    -- Recover an expired lease without allowing the
    -- previous token to complete the task.

    if v_task.status = 'processing' then

        if v_task.lease_until > v_now then
            return null;
        end if;

        update cocihub_private.recipe_image_cleanup_queue
        set
            status = case
                when attempt_count >= 5 then 'failed'
                else 'pending'
            end,
            claim_token = null,
            lease_until = null,
            last_error = 'lease_expired',
            not_before = greatest(
                not_before,
                v_now +
                cocihub_private.recipe_image_cleanup_retry_delay(
                    attempt_count
                )
            )
        where image_path = p_path;

        return null;

    end if;

    if v_task.not_before > v_now
       or v_task.attempt_count >= 5
    then
        return null;
    end if;

    v_token := gen_random_uuid();

    update cocihub_private.recipe_image_cleanup_queue
    set
        status = 'processing',
        attempt_count = attempt_count + 1,
        sealed_at = coalesce(sealed_at, v_now),
        claim_token = v_token,
        lease_until = v_now + interval '5 minutes'
    where image_path = p_path
    returning *
    into v_task;

    return jsonb_build_object(
        'imagePath', v_task.image_path,
        'recipeId', v_task.recipe_id,
        'token', v_task.claim_token,
        'attempt', v_task.attempt_count,
        'leaseUntil', v_task.lease_until
    );

end;
$function$;

-- ========================================================
-- COMPLETE OR FAIL A CLAIM
-- ========================================================

create function cocihub_private.finish_recipe_image_cleanup(
    p_path text,
    p_token uuid,
    p_error text default null
)
returns text
language plpgsql
volatile
set search_path = ''
as $function$
declare

    v_task
        cocihub_private.recipe_image_cleanup_queue%rowtype;

    v_now timestamptz;
    v_status text;

begin

    if p_path is null or p_token is null then
        raise exception 'Invalid cleanup claim'
            using errcode = '42501';
    end if;

    if p_error is not null
       and p_error not in (
           'storage_error',
           'timeout',
           'verification_failed'
       )
    then
        raise exception 'Invalid cleanup error code'
            using errcode = '22023';
    end if;

    perform cocihub_private.lock_recipe_image_cleanup_path(
        p_path
    );

    select *
    into v_task
    from cocihub_private.recipe_image_cleanup_queue
    where image_path = p_path
    for update;

    v_now := clock_timestamp();

    if not found
       or v_task.status <> 'processing'
       or v_task.claim_token is distinct from p_token
       or v_task.lease_until <= v_now
       or v_task.sealed_at is null
    then
        raise exception 'Invalid or expired cleanup claim'
            using errcode = '42501';
    end if;

    if p_error is null then

        -- SQL verifies metadata absence only.
        -- Physical API success must be verified by
        -- the future authorized processor.

        if not cocihub_private.is_recipe_image_orphan_candidate(
            p_path
        ) then
            raise exception 'Recipe image is protected'
                using errcode = '55000';
        end if;

        if exists (
            select 1
            from storage.objects
            where bucket_id = 'recipe-images'
              and name = p_path
        ) then
            raise exception 'Recipe image metadata still exists'
                using errcode = '55000';
        end if;

        update cocihub_private.recipe_image_cleanup_queue
        set
            status = 'completed',
            claim_token = null,
            lease_until = null,
            completed_at = v_now,
            last_error = null
        where image_path = p_path;

        return 'completed';

    end if;

    v_status := case
        when v_task.attempt_count >= 5 then 'failed'
        else 'pending'
    end;

    update cocihub_private.recipe_image_cleanup_queue
    set
        status = v_status,
        claim_token = null,
        lease_until = null,
        last_error = p_error,
        not_before = greatest(
            not_before,
            v_now +
            cocihub_private.recipe_image_cleanup_retry_delay(
                attempt_count
            )
        )
    where image_path = p_path;

    return v_status;

end;
$function$;

-- ========================================================
-- PRIVATE EXECUTION ONLY
-- ========================================================

alter function
    cocihub_private.lock_recipe_image_cleanup_path(text)
owner to postgres;

alter function
    cocihub_private.reject_sealed_recipe_image()
owner to postgres;

alter function
    cocihub_private.recipe_image_cleanup_retry_delay(integer)
owner to postgres;

alter function
    cocihub_private.claim_recipe_image_cleanup(text)
owner to postgres;

alter function
    cocihub_private.finish_recipe_image_cleanup(text,uuid,text)
owner to postgres;

revoke all on function
    cocihub_private.lock_recipe_image_cleanup_path(text),
    cocihub_private.reject_sealed_recipe_image(),
    cocihub_private.recipe_image_cleanup_retry_delay(integer),
    cocihub_private.claim_recipe_image_cleanup(text),
    cocihub_private.finish_recipe_image_cleanup(text,uuid,text)
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker;

-- No Storage policy changes.
-- No public processing RPC.
-- No worker grants or automatic scheduling.
