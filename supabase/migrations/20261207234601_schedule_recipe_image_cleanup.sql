-- Audit 14.4.5B.5
-- Scheduled main recipe image reconciliation.
-- Both execution controls remain disabled.

create table
cocihub_recipe_cleanup_auth.reconciliation_schedule (

    singleton boolean primary key
        default true check (singleton),

    enabled boolean not null default false,

    cursor text,

    completed_sweeps bigint not null
        default 0
        check (completed_sweeps >= 0),

    last_run_at timestamptz,

    last_result jsonb,

    created_at timestamptz not null
        default clock_timestamp()

);

alter table
    cocihub_recipe_cleanup_auth.reconciliation_schedule
owner to postgres;

alter table
    cocihub_recipe_cleanup_auth.reconciliation_schedule
enable row level security;

revoke all on table
    cocihub_recipe_cleanup_auth.reconciliation_schedule
from public, anon, authenticated, service_role,
    supabase_auth_admin, cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

insert into
    cocihub_recipe_cleanup_auth.reconciliation_schedule (
        singleton,
        enabled
    )
values (true, false);


create function
cocihub_recipe_cleanup_auth.run_scheduled_recipe_reconciliation()
returns jsonb
language plpgsql
volatile
security invoker
set search_path = ''
set lock_timeout = '2s'
as $function$
declare

    v_config
        cocihub_recipe_cleanup_auth.reconciliation_schedule%rowtype;

    v_result jsonb;

    v_cursor text;

    v_has_more boolean;

    v_scanned integer;

begin

    if current_user <> 'postgres' then

        raise exception 'Reconciliation owner required'
            using errcode = '42501';

    end if;

    select *

    into v_config

    from
        cocihub_recipe_cleanup_auth.reconciliation_schedule

    where singleton

    for update skip locked;

    if not found then

        return jsonb_build_object(
            'status', 'busy'
        );

    end if;

    if not v_config.enabled then

        return jsonb_build_object(
            'status', 'disabled'
        );

    end if;

    -- Reuse the existing bounded reconciler.
    -- No physical deletion is performed here.

    v_result :=
        cocihub_private.reconcile_recipe_image_cleanup(
            v_config.cursor,
            100
        );

    if jsonb_typeof(v_result)
           is distinct from 'object'

       or not (v_result ? 'nextCursor')

       or jsonb_typeof(v_result->'scanned')
           is distinct from 'number'

       or jsonb_typeof(v_result->'hasMore')
           is distinct from 'boolean'

    then

        raise exception 'Invalid reconciliation result';

    end if;

    v_cursor :=
        v_result->>'nextCursor';

    v_has_more :=
        (v_result->>'hasMore')::boolean;

    v_scanned :=
        (v_result->>'scanned')::integer;

    if v_scanned not between 0 and 100

       or v_has_more is distinct from
           (v_cursor is not null)

    then

        raise exception 'Invalid reconciliation cursor';

    end if;

    update
        cocihub_recipe_cleanup_auth.reconciliation_schedule

    set cursor = v_cursor,

        completed_sweeps =
            completed_sweeps +
            case
                when v_cursor is null then 1
                else 0
            end,

        last_run_at = clock_timestamp(),

        last_result = v_result

    where singleton;

    return jsonb_build_object(
        'status', 'completed',
        'scanned', v_scanned,
        'queued', v_result->'queued',
        'nextCursor', v_cursor,
        'sweepCompleted', v_cursor is null
    );

end;
$function$;


alter function
    cocihub_recipe_cleanup_auth.run_scheduled_recipe_reconciliation()
owner to postgres;

revoke all on function
    cocihub_recipe_cleanup_auth.run_scheduled_recipe_reconciliation()
from public, anon, authenticated, service_role,
    supabase_auth_admin, cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;


-- Register the hourly job, but leave it inactive.

do $migration$
declare

    v_job_id bigint;

begin

    if exists (
        select 1
        from cron.job
        where jobname =
            'cocihub-recipe-image-reconciliation'
    ) then

        raise exception 'Unexpected existing Cron job';

    end if;

    v_job_id := cron.schedule(
        'cocihub-recipe-image-reconciliation',
        '0 * * * *',
        'select cocihub_recipe_cleanup_auth.run_scheduled_recipe_reconciliation();'
    );

    perform cron.alter_job(
        job_id := v_job_id,
        active := false
    );

    if not exists (
        select 1
        from cron.job
        where jobid = v_job_id
          and not active
          and username = 'postgres'
          and database = current_database()
    ) then

        raise exception 'Inactive Cron registration failed';

    end if;

end;
$migration$;

-- No automatic activation.
-- No Storage mutations.
-- No new worker privileges.
