-- CociHub-TEST only.
-- Requires explicit rollback wrapper.
-- All versioned paths in these tests are synthetic.
-- No Storage metadata or physical object creation.

do $audit$
declare

    r constant uuid :=
        'd4bb659d-a573-47fb-bfff-a00f52160e5a';

    v_admin constant uuid :=
        'f1743d23-064a-452f-bf57-7e64b42d3cc8';

    p1 text :=
        'recipes/' || r::text ||
        '/main-' || gen_random_uuid()::text || '.png';

    p2 text;
    p3 text :=
        'recipes/' || r::text ||
        '/main-' || gen_random_uuid()::text || '.webp';

    v_legacy text;
    v_function text;
    v_role text;

    v_claim jsonb;
    v_reservation jsonb;

    v_token uuid;
    v_old_token uuid;
    v_reservation_id uuid;

    v_status text;
    v_now timestamptz;
    v_due timestamptz;
    v_sealed timestamptz;
    v_attempt integer;

    n integer;

begin

    if current_user <> 'postgres'
       or to_regclass(
           'pg_temp.audit14_processing_test_guard'
       ) is null
       or current_setting('transaction_isolation')
            <> 'read committed'
    then
        raise exception 'Expected rollback test wrapper';
    end if;

    if exists (
        select 1
        from cocihub_private.recipe_image_cleanup_queue
    ) or exists (
        select 1
        from cocihub_private.recipe_image_upload_reservations
    ) or not exists (
        select 1
        from cocihub_private.recipe_image_workflow_control
        where singleton and not enabled
    ) then
        raise exception 'Unexpected processing test baseline';
    end if;

    -- CLP-S01: private function permissions and triggers.

    foreach v_role in array array[
        'anon',
        'authenticated',
        'service_role',
        'supabase_auth_admin',
        'cocihub_image_reader',
        'cocihub_cleanup_worker'
    ]
    loop

        foreach v_function in array array[
            'cocihub_private.lock_recipe_image_cleanup_path(text)',
            'cocihub_private.reject_sealed_recipe_image()',
            'cocihub_private.recipe_image_cleanup_retry_delay(integer)',
            'cocihub_private.claim_recipe_image_cleanup(text)',
            'cocihub_private.finish_recipe_image_cleanup(text,uuid,text)'
        ]
        loop

            if has_function_privilege(
                v_role, v_function, 'EXECUTE'
            ) then
                raise exception 'Private processor exposed to %',
                    v_role;
            end if;

        end loop;

    end loop;

    if (
        select count(*)
        from pg_trigger
        where tgname in (
            'a00_recipes_reject_sealed_image',
            'a00_recipe_steps_reject_sealed_image'
        )
          and tgenabled = 'O'
          and tgfoid =
            'cocihub_private.reject_sealed_recipe_image()'::regprocedure
    ) <> 2 then
        raise exception 'Path protection triggers missing';
    end if;

    raise notice 'CLP-S01 PASS';

    -- Prepare administrative identity.

    perform set_config(
        'request.jwt.claim.sub',
        v_admin::text,
        true
    );

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', v_admin,
            'role', 'authenticated'
        )::text,
        true
    );

    if public.is_admin() is distinct from true then
        raise exception 'Administrative identity unavailable';
    end if;

    select image_path
    into strict v_legacy
    from public.recipes
    where id = r
      and status = 'draft'
      and image_revision = 0;

    -- CLP-S02: legacy, malformed, missing and premature tasks.

    perform cocihub_private.enqueue_recipe_image_cleanup(
        r, v_legacy, 'orphan_detected', false
    );

    perform cocihub_private.enqueue_recipe_image_cleanup(
        r, p1, 'orphan_detected', false
    );

    if cocihub_private.claim_recipe_image_cleanup(
        v_legacy
    ) is not null

    or cocihub_private.claim_recipe_image_cleanup(
        'invalid/path'
    ) is not null

    or cocihub_private.claim_recipe_image_cleanup(
        p3
    ) is not null

    or cocihub_private.claim_recipe_image_cleanup(
        p1
    ) is not null

    then
        raise exception 'Ineligible cleanup task claimed';
    end if;

    raise notice 'CLP-S02 PASS';

    -- CLP-S03: active reservation protection.

    v_reservation :=
        cocihub_private.reserve_recipe_image_upload(
            r, '0', 'png'
        );

    p2 := v_reservation->>'imagePath';

    v_reservation_id :=
        (v_reservation->>'reservationId')::uuid;

    perform cocihub_private.enqueue_recipe_image_cleanup(
        r, p2, 'orphan_detected', false
    );

    v_now := clock_timestamp();

    update cocihub_private.recipe_image_cleanup_queue
    set
        first_queued_at = v_now - interval '2 hours',
        last_queued_at = v_now - interval '2 hours',
        not_before = v_now - interval '1 hour'
    where image_path in (p1, p2);

    if cocihub_private.claim_recipe_image_cleanup(
        p2
    ) is not null then
        raise exception 'Active reservation claimed';
    end if;

    if exists (
        select 1
        from cocihub_private.recipe_image_cleanup_queue
        where image_path = p2
          and sealed_at is not null
    ) then
        raise exception 'Active reservation sealed';
    end if;

    raise notice 'CLP-S03 PASS';

    -- CLP-S04: exclusive token, attempt and lease.

    v_claim :=
        cocihub_private.claim_recipe_image_cleanup(p1);

    v_token := (v_claim->>'token')::uuid;

    if v_token is null
       or v_claim->>'imagePath' is distinct from p1
       or v_claim->>'attempt' is distinct from '1'
       or not exists (
           select 1
           from cocihub_private.recipe_image_cleanup_queue
           where image_path = p1
             and status = 'processing'
             and claim_token = v_token
             and attempt_count = 1
             and sealed_at is not null
             and lease_until > clock_timestamp()
             and lease_until - sealed_at =
                 interval '5 minutes'
       )
       or cocihub_private.claim_recipe_image_cleanup(
           p1
       ) is not null
    then
        raise exception 'Unexpected cleanup lease';
    end if;

    raise notice 'CLP-S04 PASS';

    -- CLP-S05: permanently sealed paths cannot be linked.

    begin

        update public.recipes
        set image_path = p1
        where id = r;

        raise exception 'Sealed recipe image accepted';

    exception when sqlstate '22023' then

        if sqlerrm <>
            'Recipe image path retired permanently'
        then
            raise;
        end if;

    end;

    if not exists (
        select 1 from public.recipe_steps
        where recipe_id = r
    ) then
        raise exception 'Expected step fixture missing';
    end if;

    begin

        update public.recipe_steps
        set image_path = p1
        where recipe_id = r;

        raise exception 'Sealed step image accepted';

    exception when sqlstate '22023' then

        if sqlerrm <>
            'Recipe image path retired permanently'
        then
            raise;
        end if;

    end;

    -- Expire the second reservation and seal its path.

    v_now := clock_timestamp();

    update cocihub_private.recipe_image_upload_reservations
    set
        created_at = v_now - interval '21 minutes',
        expires_at = v_now - interval '1 minute'
    where id = v_reservation_id;

    v_claim :=
        cocihub_private.claim_recipe_image_cleanup(p2);

    v_old_token :=
        (v_claim->>'token')::uuid;

    if v_old_token is null then
        raise exception 'Expired reservation not claimable';
    end if;

    -- Privileged rollback-only simulation:
    -- even if a reservation becomes active again,
    -- a sealed path must not authorize new uploads.

    v_now := clock_timestamp();

    update cocihub_private.recipe_image_upload_reservations
    set
        created_at = v_now,
        expires_at = v_now + interval '20 minutes'
    where id = v_reservation_id;

    update cocihub_private.recipe_image_workflow_control
    set enabled = true
    where singleton;

    if public.can_upload_reserved_recipe_image(
        p2
    ) is distinct from false then
        raise exception 'Sealed path upload authorized';
    end if;

    update cocihub_private.recipe_image_workflow_control
    set enabled = false
    where singleton;

    v_now := clock_timestamp();

    update cocihub_private.recipe_image_upload_reservations
    set
        created_at = v_now - interval '21 minutes',
        expires_at = v_now - interval '1 minute'
    where id = v_reservation_id;

    raise notice 'CLP-S05 PASS';

    -- CLP-S06: wrong token rejected; metadata-only completion.

    begin

        perform cocihub_private.finish_recipe_image_cleanup(
            p1, gen_random_uuid(), null
        );

        raise exception 'Wrong cleanup token accepted';

    exception when insufficient_privilege then

        if sqlerrm <>
            'Invalid or expired cleanup claim'
        then
            raise;
        end if;

    end;

    v_status :=
        cocihub_private.finish_recipe_image_cleanup(
            p1, v_token, null
        );

    if v_status is distinct from 'completed'
       or not exists (
           select 1
           from cocihub_private.recipe_image_cleanup_queue
           where image_path = p1
             and status = 'completed'
             and sealed_at is not null
             and completed_at is not null
             and claim_token is null
             and lease_until is null
       )
       or cocihub_private.claim_recipe_image_cleanup(
           p1
       ) is not null
    then
        raise exception 'Cleanup completion failed';
    end if;

    raise notice 'CLP-S06 PASS';

    -- CLP-S07: retry schedule and lease recovery.

    v_status :=
        cocihub_private.finish_recipe_image_cleanup(
            p2, v_old_token, 'storage_error'
        );

    select
        not_before,
        sealed_at
    into strict
        v_due,
        v_sealed
    from cocihub_private.recipe_image_cleanup_queue
    where image_path = p2;

    if v_status is distinct from 'pending'
       or v_due <= clock_timestamp()
       or v_sealed is null
       or cocihub_private.claim_recipe_image_cleanup(
           p2
       ) is not null
    then
        raise exception 'Retry schedule failed';
    end if;

    if cocihub_private.recipe_image_cleanup_retry_delay(1)
        is distinct from interval '1 minute'

    or cocihub_private.recipe_image_cleanup_retry_delay(2)
        is distinct from interval '5 minutes'

    or cocihub_private.recipe_image_cleanup_retry_delay(3)
        is distinct from interval '15 minutes'

    or cocihub_private.recipe_image_cleanup_retry_delay(4)
        is distinct from interval '60 minutes'
    then
        raise exception 'Unexpected retry intervals';
    end if;

    -- Advance the test fixture clock without waiting.

    update cocihub_private.recipe_image_cleanup_queue
    set not_before = clock_timestamp() - interval '1 second'
    where image_path = p2;

    v_claim :=
        cocihub_private.claim_recipe_image_cleanup(p2);

    v_token := (v_claim->>'token')::uuid;

    if v_token is null
       or v_token is not distinct from v_old_token
       or v_claim->>'attempt' is distinct from '2'
    then
        raise exception 'Second cleanup claim failed';
    end if;

    update cocihub_private.recipe_image_cleanup_queue
    set lease_until =
        clock_timestamp() - interval '1 second'
    where image_path = p2;

    begin

        perform cocihub_private.finish_recipe_image_cleanup(
            p2, v_token, null
        );

        raise exception 'Expired token accepted';

    exception when insufficient_privilege then

        if sqlerrm <>
            'Invalid or expired cleanup claim'
        then
            raise;
        end if;

    end;

    if cocihub_private.claim_recipe_image_cleanup(
        p2
    ) is not null then
        raise exception 'Expired lease skipped backoff';
    end if;

    if not exists (
        select 1
        from cocihub_private.recipe_image_cleanup_queue
        where image_path = p2
          and status = 'pending'
          and attempt_count = 2
          and claim_token is null
          and lease_until is null
          and last_error = 'lease_expired'
          and sealed_at = v_sealed
          and not_before > clock_timestamp()
    ) then
        raise exception 'Expired lease recovery failed';
    end if;

    raise notice 'CLP-S07 PASS';

    -- CLP-S08: bounded attempts and terminal failure.

    for n in 3..5 loop

        update cocihub_private.recipe_image_cleanup_queue
        set not_before =
            clock_timestamp() - interval '1 second'
        where image_path = p2;

        v_claim :=
            cocihub_private.claim_recipe_image_cleanup(p2);

        v_token := (v_claim->>'token')::uuid;

        if v_token is null
           or (v_claim->>'attempt')::integer <> n
        then
            raise exception 'Unexpected retry claim';
        end if;

        v_status :=
            cocihub_private.finish_recipe_image_cleanup(
                p2, v_token, 'storage_error'
            );

        if n < 5
           and v_status is distinct from 'pending'
        then
            raise exception 'Retry terminated prematurely';
        end if;

    end loop;

    if v_status is distinct from 'failed'

    or not exists (
        select 1
        from cocihub_private.recipe_image_cleanup_queue
        where image_path = p2
          and status = 'failed'
          and attempt_count = 5
          and sealed_at = v_sealed
          and claim_token is null
          and lease_until is null
    )

    or cocihub_private.claim_recipe_image_cleanup(
        p2
    ) is not null

    then
        raise exception 'Cleanup retry limit failed';
    end if;

    if (
        select image_path
        from public.recipes
        where id = r
    ) is distinct from v_legacy

    or exists (
        select 1
        from storage.objects
        where bucket_id = 'recipe-images'
          and name in (p1, p2, p3)
    )

    or not exists (
        select 1
        from cocihub_private.recipe_image_workflow_control
        where singleton and not enabled
    )

    then
        raise exception 'Original reference or workflow changed';
    end if;

    perform public.assert_recipe_is_ready_for_publication(
        '79069dfa-9522-4f4c-ac59-f238766426e2'
    );

    raise notice 'CLP-S08 PASS';

end;
$audit$;
