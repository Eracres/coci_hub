-- TEST-only acceptance.
-- Requires an enclosing rollback transaction and test guard.
-- Never writes to storage.objects.

do $audit$
declare

    v_admin constant uuid :=
        'f1743d23-064a-452f-bf57-7e64b42d3cc8';

    r1 constant uuid :=
        'd4bb659d-a573-47fb-bfff-a00f52160e5a';

    r2 constant uuid :=
        'ff3e04c3-1883-4ff8-9c4d-bcf21c7fb62e';

    v_path text;
    v_other_path text;
    v_title text;

    v_role text;
    v_function text;
    v_bad text;
    v_limit integer;

    v_state jsonb;
    v_reservation jsonb;
    v_result jsonb;

    v_id uuid;
    v_reservation_path text;

    v_record
        cocihub_private.recipe_image_cleanup_queue%rowtype;

    v_previous
        cocihub_private.recipe_image_cleanup_queue%rowtype;

    v_now timestamptz;

    v_storage_before text;
    v_storage_after text;

    v_cursor text;
    v_next text;
    v_total integer := 0;
    v_pages integer := 0;
    v_object_count integer;

begin

    if current_user <> 'postgres'
       or to_regclass(
           'pg_temp.audit14_cleanup_test_guard'
       ) is null
    then
        raise exception 'Rollback test wrapper required';
    end if;

    if not exists (
        select 1
        from cocihub_private.recipe_image_workflow_control
        where singleton and not enabled
    ) or exists (
        select 1
        from cocihub_private.recipe_image_cleanup_queue
    ) or exists (
        select 1
        from cocihub_private.recipe_image_upload_reservations
    ) then
        raise exception 'Unexpected cleanup fixture baseline';
    end if;

    select md5(coalesce(
        string_agg(
            to_jsonb(o)::text,
            chr(10)
            order by to_jsonb(o)::text
        ), ''
    ))
    into v_storage_before
    from storage.objects o;

    -- ====================================================
    -- CLQ-S01: PRIVATE SECURITY
    -- ====================================================

    if not exists (
        select 1
        from pg_class
        where oid =
            'cocihub_private.recipe_image_cleanup_queue'::regclass
          and relrowsecurity
          and pg_get_userbyid(relowner) = 'postgres'
    ) then
        raise exception 'Private queue security missing';
    end if;

    if exists (
        select 1
        from pg_policies
        where schemaname = 'cocihub_private'
          and tablename = 'recipe_image_cleanup_queue'
    ) then
        raise exception 'Unexpected queue policy';
    end if;

    foreach v_role in array array[
        'anon',
        'authenticated',
        'service_role',
        'supabase_auth_admin',
        'cocihub_image_reader',
        'cocihub_cleanup_worker'
    ]
    loop

        if has_table_privilege(
            v_role,
            'cocihub_private.recipe_image_cleanup_queue',
            'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'
        ) then
            raise exception 'Queue exposed to %', v_role;
        end if;

        foreach v_function in array array[
            'cocihub_private.recipe_image_cleanup_recipe_id(text)',
            'cocihub_private.enqueue_recipe_image_cleanup(uuid,text,text,boolean)',
            'cocihub_private.queue_retired_recipe_image()',
            'cocihub_private.is_recipe_image_orphan_candidate(text)',
            'cocihub_private.reconcile_recipe_image_cleanup(text,integer)'
        ]
        loop

            if has_function_privilege(
                v_role,
                v_function,
                'EXECUTE'
            ) then
                raise exception 'Cleanup function exposed to %',
                    v_role;
            end if;

        end loop;

    end loop;

    if not exists (
        select 1
        from pg_trigger
        where tgrelid = 'public.recipes'::regclass
          and tgname = 'recipes_queue_retired_image'
          and tgenabled = 'O'
          and tgfoid =
            'cocihub_private.queue_retired_recipe_image()'::regprocedure
    ) then
        raise exception 'Lifecycle trigger missing';
    end if;

    raise notice 'CLQ-S01 PASS';

    -- ====================================================
    -- CLQ-S02: CANONICAL PATH VALIDATION
    -- ====================================================

    select image_path
    into strict v_path
    from public.recipes
    where id = r1
      and status = 'draft'
      and image_revision = 0;

    select image_path, title
    into strict v_other_path, v_title
    from public.recipes
    where id = r2
      and status = 'draft'
      and image_revision = 0;

    if v_path is null
       or v_other_path is null
       or not exists (
           select 1
           from storage.objects
           where bucket_id = 'recipe-images'
             and name = v_path
       )
       or not exists (
           select 1
           from storage.objects
           where bucket_id = 'recipe-images'
             and name = v_other_path
       )
       or exists (
           select 1
           from public.recipe_steps
           where image_path in (v_path, v_other_path)
       )
    then
        raise exception 'Unexpected image fixtures';
    end if;

    if cocihub_private.recipe_image_cleanup_recipe_id(
        v_path
    ) is distinct from r1

    or cocihub_private.recipe_image_cleanup_recipe_id(
        'recipes/' || r1::text ||
        '/main-' || gen_random_uuid()::text || '.png'
    ) is distinct from r1
    then
        raise exception 'Canonical path parser failed';
    end if;

    foreach v_bad in array array[
        null::text,
        '',
        '../main.png',
        'recipes/' || r1::text || '/main.svg',
        'recipes/' || r1::text || '/main-invalid.png'
    ]
    loop

        if cocihub_private.recipe_image_cleanup_recipe_id(
            v_bad
        ) is not null then
            raise exception 'Malformed cleanup path accepted';
        end if;

    end loop;

    begin

        perform cocihub_private.enqueue_recipe_image_cleanup(
            r2,
            v_path,
            'detached',
            true
        );

        raise exception 'Foreign cleanup path accepted';

    exception when sqlstate '22023' then

        if sqlerrm <> 'Invalid cleanup image path' then
            raise;
        end if;

    end;

    raise notice 'CLQ-S02 PASS';

    -- ====================================================
    -- ADMINISTRATIVE IDENTITY SIMULATION
    -- ====================================================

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

    if auth.uid() is distinct from v_admin
       or public.is_admin() is distinct from true
    then
        raise exception 'Administrative identity unavailable';
    end if;

    -- ====================================================
    -- CLQ-S03: ALT EDITS DO NOT ENQUEUE IMAGES
    -- ====================================================

    v_state :=
        public.update_my_recipe_image_if_version(
            r1,
            '0',
            v_path,
            'Audit 14 cleanup alternative text'
        );

    if v_state->>'revision' is distinct from '1'
       or exists (
           select 1
           from cocihub_private.recipe_image_cleanup_queue
       )
    then
        raise exception 'ALT-only edit created cleanup work';
    end if;

    raise notice 'CLQ-S03 PASS';

    -- ====================================================
    -- CLQ-S04: TRANSACTIONAL DETACHMENT
    -- ====================================================

    v_state :=
        public.update_my_recipe_image_if_version(
            r1,
            '1',
            null,
            null
        );

    select *
    into strict v_record
    from cocihub_private.recipe_image_cleanup_queue
    where image_path = v_path;

    if v_state->>'revision' is distinct from '2'
       or v_state->'imagePath' is distinct from 'null'::jsonb
       or v_record.recipe_id is distinct from r1
       or v_record.reason is distinct from 'detached'
       or v_record.not_before <
           v_record.last_queued_at + interval '1 hour'
       or not
           cocihub_private.is_recipe_image_orphan_candidate(
               v_path
           )
    then
        raise exception 'Detachment queue registration failed';
    end if;

    raise notice 'CLQ-S04 PASS';

    -- ====================================================
    -- CLQ-S05: REATTACHMENT AND GRACE REFRESH
    -- ====================================================

    v_previous := v_record;

    perform public.update_my_recipe_image(
        r1,
        v_path,
        'Audit 14 temporary reattachment'
    );

    if cocihub_private.is_recipe_image_orphan_candidate(
        v_path
    ) is distinct from false then
        raise exception 'Reattached image considered orphan';
    end if;

    v_state :=
        public.get_my_recipe_image_snapshot(r1);

    perform public.update_my_recipe_image_if_version(
        r1,
        v_state->>'revision',
        null,
        null
    );

    select *
    into strict v_record
    from cocihub_private.recipe_image_cleanup_queue
    where image_path = v_path;

    if (
        select count(*)
        from cocihub_private.recipe_image_cleanup_queue
    ) <> 1
       or v_record.first_queued_at
            is distinct from v_previous.first_queued_at
       or v_record.last_queued_at <
            v_previous.last_queued_at
       or v_record.not_before <
            v_previous.not_before
       or v_record.not_before <
            v_record.last_queued_at + interval '1 hour'
    then
        raise exception 'Cleanup grace refresh failed';
    end if;

    raise notice 'CLQ-S05 PASS';

    -- ====================================================
    -- CLQ-S06: RECIPE DELETION RETAINS CLEANUP RECORD
    -- ====================================================

    perform public.delete_recipe(
        r2,
        v_title
    );

    if exists (
        select 1
        from public.recipes
        where id = r2
    ) or not exists (
        select 1
        from cocihub_private.recipe_image_cleanup_queue
        where recipe_id = r2
          and image_path = v_other_path
          and reason = 'recipe_deleted'
    ) or not exists (
        select 1
        from storage.objects
        where bucket_id = 'recipe-images'
          and name = v_other_path
    ) then
        raise exception 'Deleted recipe cleanup record missing';
    end if;

    raise notice 'CLQ-S06 PASS';

    -- ====================================================
    -- CLQ-S07: ACTIVE RESERVATION PROTECTION
    -- ====================================================

    v_state :=
        public.get_my_recipe_image_snapshot(r1);

    v_reservation :=
        cocihub_private.reserve_recipe_image_upload(
            r1,
            v_state->>'revision',
            'png'
        );

    v_id := (v_reservation->>'reservationId')::uuid;
    v_reservation_path := v_reservation->>'imagePath';

    if v_id is null
       or v_reservation_path is null
       or cocihub_private.is_recipe_image_orphan_candidate(
           v_reservation_path
       ) is distinct from false
    then
        raise exception 'Active reservation not protected';
    end if;

    v_now := clock_timestamp();

    update cocihub_private.recipe_image_upload_reservations
    set
        created_at = v_now - interval '21 minutes',
        expires_at = v_now - interval '1 minute'
    where id = v_id;

    if cocihub_private.is_recipe_image_orphan_candidate(
        v_reservation_path
    ) is distinct from true then
        raise exception 'Expired reservation remains protected';
    end if;

    raise notice 'CLQ-S07 PASS';

    -- ====================================================
    -- CLQ-S08: DISCOVERY AND IDEMPOTENCE
    -- ====================================================

    -- Simulate a missing queue entry for an existing,
    -- temporarily detached physical image.
    -- This fixture mutation is rolled back.

    delete from cocihub_private.recipe_image_cleanup_queue
    where image_path = v_path;

    v_result :=
        cocihub_private.reconcile_recipe_image_cleanup(
            null,
            100
        );

    if v_result->>'queued' is distinct from '1'
       or v_result->>'hasMore' is distinct from 'false'
       or not exists (
           select 1
           from cocihub_private.recipe_image_cleanup_queue
           where image_path = v_path
             and reason = 'orphan_detected'
       )
    then
        raise exception 'Orphan reconciliation failed: %',
            v_result;
    end if;

    select *
    into strict v_previous
    from cocihub_private.recipe_image_cleanup_queue
    where image_path = v_path;

    v_result :=
        cocihub_private.reconcile_recipe_image_cleanup(
            null,
            100
        );

    select *
    into strict v_record
    from cocihub_private.recipe_image_cleanup_queue
    where image_path = v_path;

    if v_result->>'queued' is distinct from '0'
       or to_jsonb(v_record)
            is distinct from to_jsonb(v_previous)
       or exists (
           select 1
           from cocihub_private.recipe_image_cleanup_queue
           where image_path = v_reservation_path
       )
    then
        raise exception 'Reconciliation is not idempotent';
    end if;

    raise notice 'CLQ-S08 PASS';

    -- ====================================================
    -- CLQ-S09: BOUNDED CURSOR RECONCILIATION
    -- ====================================================

    foreach v_limit in array array[
        null::integer, 0, -1, 101
    ]
    loop

        begin

            perform
                cocihub_private.reconcile_recipe_image_cleanup(
                    null,
                    v_limit
                );

            raise exception 'Invalid page limit accepted';

        exception when sqlstate '22023' then

            if sqlerrm <>
                'Invalid cleanup reconciliation limit'
            then
                raise;
            end if;

        end;

    end loop;

    select count(*)
    into v_object_count
    from storage.objects
    where bucket_id = 'recipe-images'
      and name is not null;

    v_cursor := null;

    loop

        v_pages := v_pages + 1;

        if v_pages > v_object_count + 1 then
            raise exception 'Reconciliation cursor did not terminate';
        end if;

        v_result :=
            cocihub_private.reconcile_recipe_image_cleanup(
                v_cursor,
                1
            );

        if (v_result->>'scanned')::integer > 1 then
            raise exception 'Reconciliation page limit exceeded';
        end if;

        v_total := v_total +
            (v_result->>'scanned')::integer;

        if v_result->>'hasMore' = 'false' then

            if v_result->'nextCursor'
                is distinct from 'null'::jsonb
            then
                raise exception 'Terminal cursor is not null';
            end if;

            exit;

        end if;

        v_next := v_result->>'nextCursor';

        if v_next is null
           or (
               v_cursor is not null
               and v_next collate "C" <=
                   v_cursor collate "C"
           )
        then
            raise exception 'Invalid next cursor';
        end if;

        v_cursor := v_next;

    end loop;

    if v_total <> v_object_count then
        raise exception 'Incomplete reconciliation traversal';
    end if;

    raise notice 'CLQ-S09 PASS';

    -- ====================================================
    -- CLQ-S10: STORAGE ISOLATION AND PUBLICATION
    -- ====================================================

    select md5(coalesce(
        string_agg(
            to_jsonb(o)::text,
            chr(10)
            order by to_jsonb(o)::text
        ), ''
    ))
    into v_storage_after
    from storage.objects o;

    if v_storage_after is distinct from v_storage_before
       or not exists (
           select 1
           from cocihub_private.recipe_image_workflow_control
           where singleton and not enabled
       )
       or exists (
           select 1
           from cocihub_private.recipe_image_cleanup_queue q
           join public.recipes r
             on r.image_path = q.image_path
       )
    then
        raise exception 'Storage isolation or reference protection failed';
    end if;

    perform public.assert_recipe_is_ready_for_publication(
        '79069dfa-9522-4f4c-ac59-f238766426e2'
    );

    raise notice 'CLQ-S10 PASS';

end;
$audit$;
