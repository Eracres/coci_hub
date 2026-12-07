-- Execute exclusively inside a rollback transaction.

do $audit$
declare

    v_role text;

    v_result jsonb;

    v_objects_before bigint;

    v_queue_before text;

    v_queue_after text;

begin

    if current_user <> 'postgres'

       or to_regclass(
           'pg_temp.audit14_schedule_test_guard'
       ) is null

    then

        raise exception 'Expected rollback test wrapper';

    end if;


    -- RCS-S01: private schedule registry and runner.

    foreach v_role in array array[
        'anon',
        'authenticated',
        'service_role',
        'supabase_auth_admin',
        'cocihub_image_reader',
        'cocihub_cleanup_worker',
        'cocihub_recipe_cleanup_worker'
    ]
    loop

        if has_table_privilege(
            v_role,
            'cocihub_recipe_cleanup_auth.reconciliation_schedule',
            'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'
        )

        or has_function_privilege(
            v_role,
            'cocihub_recipe_cleanup_auth.run_scheduled_recipe_reconciliation()',
            'EXECUTE'
        )

        then

            raise exception 'Scheduler privileges exposed: %',
                v_role;

        end if;

    end loop;

    raise notice 'RCS-S01 PASS';


    -- RCS-S02: initial state is disabled.

    if not exists (
        select 1
        from
            cocihub_recipe_cleanup_auth.reconciliation_schedule
        where singleton
          and not enabled
          and cursor is null
          and completed_sweeps = 0
          and last_run_at is null
          and last_result is null
    ) then

        raise exception 'Unexpected scheduler initial state';

    end if;

    raise notice 'RCS-S02 PASS';


    -- RCS-S03: exactly one inactive hourly job.

    if (
        select count(*)
        from cron.job
        where jobname =
            'cocihub-recipe-image-reconciliation'
          and schedule = '0 * * * *'
          and not active
          and username = 'postgres'
          and database = current_database()
          and command =
            'select cocihub_recipe_cleanup_auth.run_scheduled_recipe_reconciliation();'
    ) <> 1 then

        raise exception 'Unexpected Cron configuration';

    end if;

    raise notice 'RCS-S03 PASS';


    -- RCS-S04: disabled runner leaves queue unchanged.

    select md5(coalesce(
        string_agg(
            to_jsonb(q)::text,
            chr(10)
            order by q.image_path
        ),
        ''
    ))

    into v_queue_before

    from cocihub_private.recipe_image_cleanup_queue q;

    v_result :=
        cocihub_recipe_cleanup_auth.run_scheduled_recipe_reconciliation();

    select md5(coalesce(
        string_agg(
            to_jsonb(q)::text,
            chr(10)
            order by q.image_path
        ),
        ''
    ))

    into v_queue_after

    from cocihub_private.recipe_image_cleanup_queue q;

    if (v_result->>'status')
           is distinct from 'disabled'

       or v_queue_before
           is distinct from v_queue_after

    then

        raise exception 'Disabled runner modified queue';

    end if;

    raise notice 'RCS-S04 PASS';


    -- RCS-S05: bounded reconciliation and state persistence.
    -- Temporary activation inside rollback only.

    select count(*)
    into v_objects_before
    from storage.objects;

    update
        cocihub_recipe_cleanup_auth.reconciliation_schedule

    set enabled = true

    where singleton;

    v_result :=
        cocihub_recipe_cleanup_auth.run_scheduled_recipe_reconciliation();

    if (v_result->>'status')
           is distinct from 'completed'

       or (v_result->>'scanned')::integer
           not between 0 and 100

       or not exists (
            select 1
            from
                cocihub_recipe_cleanup_auth.reconciliation_schedule
            where singleton
              and last_run_at is not null
              and last_result is not null
              and cursor is not distinct from
                  (v_result->>'nextCursor')
              and completed_sweeps =
                  case
                      when cursor is null then 1
                      else 0
                  end
       )

    then

        raise exception 'Reconciliation state invalid';

    end if;

    raise notice 'RCS-S05 PASS';


    -- RCS-S06: no deletion or worker activation.

    if (
        select count(*)
        from storage.objects
    ) <> v_objects_before

    or exists (
        select 1
        from cocihub_recipe_cleanup_auth.worker_identity
        where enabled
    )

    or exists (
        select 1
        from cocihub_recipe_cleanup_auth.storage_permit
    )

    or exists (
        select 1
        from cocihub_recipe_cleanup_auth.active_run
    )

    or exists (
        select 1
        from cron.job
        where jobname =
            'cocihub-recipe-image-reconciliation'
          and active
    )

    then

        raise exception 'Unexpected scheduler side effect';

    end if;

    raise notice 'RCS-S06 PASS';

    raise notice 'SCHEDULE SQL ACCEPTANCE: 6/6 PASS';

end;
$audit$;
