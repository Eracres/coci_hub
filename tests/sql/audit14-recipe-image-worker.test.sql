-- CociHub TEST only.
-- Execute in an explicit rollback transaction.
-- Simulated database sessions, no actual JWT issuance.
-- No Storage API requests or physical deletions.

do $audit$
declare

    v_worker uuid;

    v_session uuid := gen_random_uuid();

    v_second_session uuid := gen_random_uuid();

    v_recipe constant uuid :=
        'bac7f744-6631-4089-ba1e-62b98932b32a';

    v_path constant text :=
        'recipes/bac7f744-6631-4089-ba1e-62b98932b32a/main-ccd02fbb-341a-44c6-8098-8e9f9077cdc1.jpg';

    v_missing_path constant text :=
        'recipes/bac7f744-6631-4089-ba1e-62b98932b32a/main-018877ac-3c2c-45dc-a846-54e8b139ef9e.jpg';

    v_role text;

    v_claim jsonb;

    v_result jsonb;

    v_token uuid;

    v_now timestamptz;

begin

    if current_user <> 'postgres'
       or to_regclass(
           'pg_temp.audit14_worker_test_guard'
       ) is null
    then

        raise exception 'Expected rollback test wrapper';

    end if;

    select user_id

    into strict v_worker

    from cocihub_recipe_cleanup_auth.worker_identity

    where singleton and not enabled;

    -- WRK-S01: RPC privileges isolated.

    foreach v_role in array array[
        'anon',
        'authenticated',
        'service_role',
        'supabase_auth_admin',
        'cocihub_image_reader',
        'cocihub_cleanup_worker'
    ]
    loop

        if has_function_privilege(
            v_role,
            'public.claim_next_recipe_image_cleanup()',
            'EXECUTE'
        ) or has_function_privilege(
            v_role,
            'public.finish_recipe_image_cleanup_run(uuid,text)',
            'EXECUTE'
        ) then

            raise exception 'Unexpected RPC grant: %',
                v_role;

        end if;

    end loop;

    if not has_function_privilege(
        'cocihub_recipe_cleanup_worker',
        'public.claim_next_recipe_image_cleanup()',
        'EXECUTE'
    ) or not has_function_privilege(
        'cocihub_recipe_cleanup_worker',
        'public.finish_recipe_image_cleanup_run(uuid,text)',
        'EXECUTE'
    ) then

        raise exception 'Worker RPC grants missing';

    end if;

    raise notice 'WRK-S01 PASS';

    -- WRK-S02: private execution registry inaccessible.

    if has_table_privilege(
        'cocihub_recipe_cleanup_worker',
        'cocihub_recipe_cleanup_auth.active_run',
        'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'
    ) or has_function_privilege(
        'cocihub_recipe_cleanup_worker',
        'cocihub_recipe_cleanup_auth.require_worker_session()',
        'EXECUTE'
    ) then

        raise exception 'Private worker access exposed';

    end if;

    raise notice 'WRK-S02 PASS';

    -- WRK-S03: disabled worker rejected.

    perform set_config(
        'request.jwt.claim.sub',
        v_worker::text,
        true
    );

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', v_worker,
            'role', 'cocihub_recipe_cleanup_worker',
            'session_id', v_session
        )::text,
        true
    );

    execute 'set local role cocihub_recipe_cleanup_worker';

    begin

        perform public.claim_next_recipe_image_cleanup();

        raise exception 'Disabled worker accepted';

    exception when insufficient_privilege then
        if sqlerrm <> 'Cleanup worker disabled' then
            raise;
        end if;
    end;

    execute 'reset role';

    raise notice 'WRK-S03 PASS';

    -- WRK-S04: nonexistent session rejected.

    update cocihub_recipe_cleanup_auth.worker_identity

    set enabled = true

    where singleton;

    execute 'set local role cocihub_recipe_cleanup_worker';

    begin

        perform public.claim_next_recipe_image_cleanup();

        raise exception 'Nonexistent session accepted';

    exception when insufficient_privilege then
        if sqlerrm <> 'Cleanup worker session unavailable' then
            raise;
        end if;
    end;

    execute 'reset role';

    raise notice 'WRK-S04 PASS';

    -- Synthetic session rows exist only inside rollback.
    -- These are not real authenticated API sessions.

    insert into auth.sessions (
        id,
        user_id,
        created_at,
        updated_at
    )
    values
        (
            v_session,
            v_worker,
            clock_timestamp(),
            clock_timestamp()
        ),
        (
            v_second_session,
            v_worker,
            clock_timestamp(),
            clock_timestamp()
        );

    -- WRK-S05: no eligible tasks.

    execute 'set local role cocihub_recipe_cleanup_worker';

    v_result :=
        public.claim_next_recipe_image_cleanup();

    if (v_result->>'status') is distinct from 'idle' then
        raise exception 'Expected idle worker';
    end if;

    execute 'reset role';

    raise notice 'WRK-S05 PASS';

    -- Temporarily detach the existing test image.
    -- The Storage object is never modified.

    update public.recipes

    set image_path = null,
        image_alt = null

    where id = v_recipe
      and status = 'draft'
      and image_revision = 7
      and image_path = v_path;

    if not found then
        raise exception 'Expected test fixture unavailable';
    end if;

    v_now := clock_timestamp();

    update cocihub_private.recipe_image_cleanup_queue

    set first_queued_at =
            v_now - interval '2 hours',

        last_queued_at =
            v_now - interval '2 hours',

        not_before =
            v_now - interval '1 hour'

    where image_path = v_path;

    -- WRK-S06: server-selected claim with exact permit.

    execute 'set local role cocihub_recipe_cleanup_worker';

    v_claim :=
        public.claim_next_recipe_image_cleanup();

    execute 'reset role';

    if (v_claim->>'status') is distinct from 'claimed'
       or (v_claim->>'imagePath') is distinct from v_path
       or (v_claim->>'recipeId') is distinct from v_recipe::text
       or (v_claim->>'storageRequired') is distinct from 'true'
       or (v_claim->>'attempt') is distinct from '1'
    then
        raise exception 'Unexpected worker claim';
    end if;

    v_token := (v_claim->>'token')::uuid;

    if v_token is null

       or not exists (
           select 1
           from cocihub_recipe_cleanup_auth.active_run r
           join cocihub_recipe_cleanup_auth.storage_permit p
             on p.claim_token = r.claim_token
            and p.image_path = r.image_path
            and p.session_id = r.session_id
            and p.user_id = r.user_id
           join storage.objects o
             on o.id = p.object_id
            and o.name = p.image_path
            and o.owner_id = p.object_owner_id
            and o.updated_at = p.object_updated_at
           where r.image_path = v_path
             and r.claim_token = v_token
             and r.session_id = v_session
             and o.bucket_id = 'recipe-images'
             and p.expires_at > clock_timestamp()
       )
    then
        raise exception 'Exact permit binding unavailable';
    end if;

    raise notice 'WRK-S06 PASS';

    -- WRK-S07: repeated claim cannot acquire another task.

    execute 'set local role cocihub_recipe_cleanup_worker';

    v_result :=
        public.claim_next_recipe_image_cleanup();

    if (v_result->>'status') is distinct from 'busy' then
        raise exception 'Overlapping claim accepted';
    end if;

    raise notice 'WRK-S07 PASS';

    -- WRK-S08: wrong token rejected.

    begin

        perform public.finish_recipe_image_cleanup_run(
            gen_random_uuid(),
            'storage_error'
        );

        raise exception 'Incorrect claim token accepted';

    exception when insufficient_privilege then
        if sqlerrm <> 'Cleanup run not authorized' then
            raise;
        end if;
    end;

    raise notice 'WRK-S08 PASS';

    -- WRK-S09: a second session cannot finish the task.

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', v_worker,
            'role', 'cocihub_recipe_cleanup_worker',
            'session_id', v_second_session
        )::text,
        true
    );

    begin

        perform public.finish_recipe_image_cleanup_run(
            v_token,
            'storage_error'
        );

        raise exception 'Different session accepted';

    exception when insufficient_privilege then
        if sqlerrm <> 'Cleanup run not authorized' then
            raise;
        end if;
    end;

    raise notice 'WRK-S09 PASS';

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', v_worker,
            'role', 'cocihub_recipe_cleanup_worker',
            'session_id', v_session
        )::text,
        true
    );

    -- WRK-S10: completion forbidden while metadata exists.

    begin

        perform public.finish_recipe_image_cleanup_run(
            v_token,
            null
        );

        raise exception 'Existing object marked completed';

    exception when sqlstate '55000' then
        if sqlerrm <> 'Recipe image metadata still exists' then
            raise;
        end if;
    end;

    raise notice 'WRK-S10 PASS';

    -- WRK-S11: failure recorded and permit removed.

    if public.finish_recipe_image_cleanup_run(
        v_token,
        'storage_error'
    ) is distinct from 'pending'
    then
        raise exception 'Expected retry state';
    end if;

    execute 'reset role';

    if exists (
        select 1
        from cocihub_recipe_cleanup_auth.active_run
    ) or exists (
        select 1
        from cocihub_recipe_cleanup_auth.storage_permit
    ) or not exists (
        select 1
        from cocihub_private.recipe_image_cleanup_queue
        where image_path = v_path
          and status = 'pending'
          and attempt_count = 1
          and last_error = 'storage_error'
          and sealed_at is not null
          and claim_token is null
          and lease_until is null
          and not_before > clock_timestamp()
    ) then

        raise exception 'Retry or permit state invalid';

    end if;

    raise notice 'WRK-S11 PASS';

    -- Prepare a previously deleted test path.
    -- No physical object is created or removed.

    if exists (
        select 1
        from storage.objects
        where bucket_id = 'recipe-images'
          and name = v_missing_path
    ) then
        raise exception 'Expected absent test object';
    end if;

    v_now := clock_timestamp();

    update cocihub_private.recipe_image_cleanup_queue

    set status = 'pending',
        attempt_count = 0,
        completed_at = null,
        last_error = null,

        first_queued_at =
            v_now - interval '2 hours',

        last_queued_at =
            v_now - interval '2 hours',

        not_before =
            v_now - interval '1 hour'

    where image_path = v_missing_path
      and status = 'completed'
      and sealed_at is not null;

    if not found then
        raise exception 'Previous cleanup task unavailable';
    end if;

    -- WRK-S12: absent metadata requires no Storage permit.

    execute 'set local role cocihub_recipe_cleanup_worker';

    v_claim :=
        public.claim_next_recipe_image_cleanup();

    execute 'reset role';

    if (v_claim->>'status') is distinct from 'claimed'
       or (v_claim->>'imagePath')
           is distinct from v_missing_path
       or (v_claim->>'storageRequired')
           is distinct from 'false'
       or v_claim->>'permitExpiresAt' is not null
       or exists (
           select 1
           from cocihub_recipe_cleanup_auth.storage_permit
       )
    then

        raise exception 'Unexpected absent-object claim';

    end if;

    v_token := (v_claim->>'token')::uuid;

    raise notice 'WRK-S12 PASS';

    -- WRK-S13: SQL completion of absent metadata.
    -- Physical absence verification belongs to the processor.

    execute 'set local role cocihub_recipe_cleanup_worker';

    if public.finish_recipe_image_cleanup_run(
        v_token,
        null
    ) is distinct from 'completed'
    then
        raise exception 'Expected completion';
    end if;

    execute 'reset role';

    if exists (
        select 1
        from cocihub_recipe_cleanup_auth.active_run
    ) or exists (
        select 1
        from cocihub_recipe_cleanup_auth.storage_permit
    ) or not exists (
        select 1
        from cocihub_private.recipe_image_cleanup_queue
        where image_path = v_missing_path
          and status = 'completed'
          and sealed_at is not null
          and claim_token is null
          and lease_until is null
    ) then

        raise exception 'Unexpected completed state';

    end if;

    raise notice 'WRK-S13 PASS';

    -- WRK-S14: completed token cannot be reused.

    execute 'set local role cocihub_recipe_cleanup_worker';

    begin

        perform public.finish_recipe_image_cleanup_run(
            v_token,
            null
        );

        raise exception 'Completed token accepted again';

    exception when insufficient_privilege then
        if sqlerrm <> 'Cleanup run not authorized' then
            raise;
        end if;
    end;

    execute 'reset role';

    raise notice 'WRK-S14 PASS';

    raise notice 'WORKER RPC ACCEPTANCE: 14/14 PASS';

end;
$audit$;
