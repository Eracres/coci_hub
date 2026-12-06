-- Audit 14: TEST-only acceptance.
-- Execute as postgres inside an explicit rollback transaction.
-- No writes to storage.objects and no physical Storage operations.

set local statement_timeout = '30s';
set local lock_timeout = '5s';

-- ========================================================
-- WF-S01: PRIVATE CONTROL AND FUNCTION SECURITY
-- ========================================================

do $audit$
declare
    v_role text;
    v_function text;
begin

    if current_user <> 'postgres' then
        raise exception 'Unexpected test execution role';
    end if;

    if (
        select count(*)
        from cocihub_private.recipe_image_workflow_control
        where singleton and not enabled
    ) <> 1 then
        raise exception 'Workflow must be initially disabled';
    end if;

    if not exists (
        select 1
        from pg_class
        where oid =
            'cocihub_private.recipe_image_workflow_control'::regclass
          and relrowsecurity
          and pg_get_userbyid(relowner) = 'postgres'
    ) then
        raise exception 'Private control security missing';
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
            'cocihub_private.recipe_image_workflow_control',
            'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'
        ) then
            raise exception 'Workflow control exposed to %', v_role;
        end if;

    end loop;

    foreach v_function in array array[
        'public.reserve_recipe_image_upload(uuid,text,text)',
        'public.can_upload_reserved_recipe_image(text)',
        'public.finalize_recipe_image_upload(uuid,uuid,text)'
    ]
    loop

        if not has_function_privilege(
            'authenticated', v_function, 'EXECUTE'
        ) or not exists (
            select 1 from pg_proc
            where oid = v_function::regprocedure
              and prosecdef
              and pg_get_userbyid(proowner) = 'postgres'
              and 'search_path=""' = any(proconfig)
        ) then
            raise exception 'Unexpected public function security';
        end if;

        foreach v_role in array array[
            'anon',
            'service_role',
            'supabase_auth_admin',
            'cocihub_image_reader',
            'cocihub_cleanup_worker'
        ]
        loop

            if v_role = 'anon'
               and v_function =
                   'public.can_upload_reserved_recipe_image(text)'
            then

                if not has_function_privilege(
                    v_role, v_function, 'EXECUTE'
                ) then
                    raise exception 'Anonymous policy helper unavailable';
                end if;

                continue;

            end if;

            if has_function_privilege(
                v_role, v_function, 'EXECUTE'
            ) then
                raise exception 'Unexpected function grant to %', v_role;
            end if;

        end loop;

    end loop;

    raise notice 'WF-S01 PASS';

end;
$audit$;

-- ========================================================
-- WF-S02: DISABLED PUBLIC WORKFLOW
-- ========================================================

select set_config(
    'request.jwt.claim.sub',
    '3cb8c54b-0238-4e8d-bf42-fe7cd8aac55c',
    true
);

select set_config(
    'request.jwt.claims',
    '{"sub":"3cb8c54b-0238-4e8d-bf42-fe7cd8aac55c","role":"authenticated"}',
    true
);

set local role authenticated;

do $audit$
begin

    begin

        perform public.reserve_recipe_image_upload(
            'd4bb659d-a573-47fb-bfff-a00f52160e5a',
            '0', 'png'
        );

        raise exception 'Disabled reservation workflow accepted';

    exception when sqlstate '55000' then

        if sqlerrm <> 'Recipe image workflow disabled' then
            raise;
        end if;

    end;

    begin

        perform public.finalize_recipe_image_upload(
            'd4bb659d-a573-47fb-bfff-a00f52160e5a',
            gen_random_uuid(),
            'Temporary audit image'
        );

        raise exception 'Disabled finalization workflow accepted';

    exception when sqlstate '55000' then

        if sqlerrm <> 'Recipe image workflow disabled' then
            raise;
        end if;

    end;

    if public.can_upload_reserved_recipe_image(
        'invalid/path'
    ) is distinct from false then
        raise exception 'Disabled upload authorization accepted';
    end if;

    raise notice 'WF-S02 PASS';

end;
$audit$;

reset role;

-- ========================================================
-- TEMPORARY TEST ACTIVATION AND FIXTURES
-- ========================================================

update cocihub_private.recipe_image_workflow_control
set enabled = true
where singleton;

do $audit$
declare

    v_user constant uuid :=
        '3cb8c54b-0238-4e8d-bf42-fe7cd8aac55c';

    v_admin constant uuid :=
        'f1743d23-064a-452f-bf57-7e64b42d3cc8';

    r1 constant uuid :=
        'd4bb659d-a573-47fb-bfff-a00f52160e5a';

    r2 constant uuid :=
        'ff3e04c3-1883-4ff8-9c4d-bcf21c7fb62e';

    r3 constant uuid :=
        'dddebdcc-85f7-462d-bb38-50e49deb9d75';

    r4 uuid := gen_random_uuid();

    v_first jsonb;
    v_second jsonb;
    v_third jsonb;

    v_id uuid;
    v_path text;
    v_original jsonb;
    v_current jsonb;
    v_recipe uuid;
    v_new_id uuid;

    v_now timestamptz;
    n integer;

begin

    if auth.uid() is distinct from v_user then
        raise exception 'Unexpected fixture identity';
    end if;

    if (
        select count(*)
        from public.recipes
        where id in (r1, r2, r3)
          and status = 'draft'
          and image_revision = 0
    ) <> 3 then
        raise exception 'Expected draft fixtures missing';
    end if;

    update public.recipes
    set author_id = v_user
    where id in (r1, r2, r3);

    insert into public.recipes (
        id, author_id, title, slug
    )
    values (
        r4,
        v_user,
        'Audit 14 temporary quota draft',
        'audit14-workflow-' || r4::text
    );

    v_original := public.get_my_recipe_image_snapshot(r1);

    -- WF-S03: reserve unique paths and authorize owner upload.

    v_first := public.reserve_recipe_image_upload(
        r1, '0', 'png'
    );

    v_second := public.reserve_recipe_image_upload(
        r1, '0', 'png'
    );

    v_third := public.reserve_recipe_image_upload(
        r1, '0', 'webp'
    );

    v_id := (v_first->>'reservationId')::uuid;
    v_path := v_first->>'imagePath';

    if v_id is null
       or v_path is distinct from (
           'recipes/' || r1::text ||
           '/main-' || v_id::text || '.png'
       )
       or v_second->>'imagePath' is null
       or v_third->>'imagePath' is null
       or v_second->>'imagePath' = v_path
       or v_third->>'imagePath' = v_path
       or v_second->>'imagePath' = v_third->>'imagePath'
       or public.can_upload_reserved_recipe_image(v_path)
            is distinct from true
       or public.get_my_recipe_image_snapshot(r1)
            is distinct from v_original
    then
        raise exception 'Unexpected reservation contract';
    end if;

    raise notice 'WF-S03 PASS';

    -- WF-S04: arbitrary paths and reservation theft.

    if public.can_upload_reserved_recipe_image(
        'recipes/' || r1::text ||
        '/main-' || gen_random_uuid()::text || '.png'
    ) is distinct from false then
        raise exception 'Unreserved path authorized';
    end if;

    perform set_config(
        'request.jwt.claim.sub', v_admin::text, true
    );

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', v_admin,
            'role', 'authenticated'
        )::text,
        true
    );

    if public.is_admin() is distinct from true
       or public.can_upload_reserved_recipe_image(v_path)
            is distinct from false
    then
        raise exception 'Administrative reservation theft authorized';
    end if;

    begin

        perform public.finalize_recipe_image_upload(
            r1, v_id, 'Unauthorized image'
        );

        raise exception 'Foreign reservation finalized';

    exception when insufficient_privilege then

        if sqlerrm <> 'Reservation not authorized' then
            raise;
        end if;

    end;

    perform set_config(
        'request.jwt.claim.sub', v_user::text, true
    );

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', v_user,
            'role', 'authenticated'
        )::text,
        true
    );

    raise notice 'WF-S04 PASS';

    -- WF-S05: per-recipe quota remains effective.

    begin

        perform public.reserve_recipe_image_upload(
            r1, '0', 'jpg'
        );

        raise exception 'Recipe reservation quota bypassed';

    exception when sqlstate 'PT429' then

        if sqlerrm <>
            'Too many active recipe image reservations'
        then
            raise;
        end if;

    end;

    raise notice 'WF-S05 PASS';

    -- WF-S06: global active reservation quota.

    foreach v_recipe in array array[r2, r3]
    loop

        for n in 1..3 loop

            perform public.reserve_recipe_image_upload(
                v_recipe, '0', 'png'
            );

        end loop;

    end loop;

    if (
        select count(*)
        from cocihub_private.recipe_image_upload_reservations
        where requested_by = v_user
          and state = 'reserved'
          and expires_at > clock_timestamp()
    ) <> 9 then
        raise exception 'Unexpected global reservation count';
    end if;

    begin

        perform public.reserve_recipe_image_upload(
            r4, '0', 'png'
        );

        raise exception 'User reservation quota bypassed';

    exception when sqlstate 'PT429' then

        if sqlerrm <>
            'Too many active user image reservations'
        then
            raise;
        end if;

    end;

    raise notice 'WF-S06 PASS';

    -- WF-S07: missing object cannot be finalized.

    begin

        perform public.finalize_recipe_image_upload(
            r1, v_id, 'Temporary audit image'
        );

        raise exception 'Missing object finalized';

    exception when sqlstate '22023' then

        if sqlerrm <> 'Recipe image metadata missing' then
            raise;
        end if;

    end;

    if not exists (
        select 1
        from cocihub_private.recipe_image_upload_reservations
        where id = v_id
          and state = 'reserved'
          and finished_at is null
    ) or public.get_my_recipe_image_snapshot(r1)
        is distinct from v_original
    then
        raise exception 'Failed finalization changed state';
    end if;

    raise notice 'WF-S07 PASS';

    -- WF-S08: obsolete reservation cannot be used.

    v_current := public.update_my_recipe_image_if_version(
        r1,
        '0',
        v_original->>'imagePath',
        'Audit 14 updated alternative text'
    );

    if v_current->>'revision' is distinct from '1'
       or public.can_upload_reserved_recipe_image(v_path)
            is distinct from false
    then
        raise exception 'Obsolete upload still authorized';
    end if;

    begin

        perform public.finalize_recipe_image_upload(
            r1, v_id, 'Outdated audit image'
        );

        raise exception 'Obsolete reservation finalized';

    exception when sqlstate 'PT409' then

        if sqlerrm <> 'Recipe image revision conflict' then
            raise;
        end if;

    end;

    if public.get_my_recipe_image_snapshot(r1)
        is distinct from v_current
    then
        raise exception 'Obsolete finalization modified recipe';
    end if;

    raise notice 'WF-S08 PASS';

    -- WF-S09: expired reservation rejection.

    v_id := (
        select id
        from cocihub_private.recipe_image_upload_reservations
        where recipe_id = r2
        order by created_at, id
        limit 1
    );

    v_now := clock_timestamp();

    update cocihub_private.recipe_image_upload_reservations
    set
        created_at = v_now - interval '21 minutes',
        expires_at = v_now - interval '1 minute'
    where id = v_id;

    if public.can_upload_reserved_recipe_image(
        (
            select image_path
            from cocihub_private.recipe_image_upload_reservations
            where id = v_id
        )
    ) is distinct from false then
        raise exception 'Expired upload authorized';
    end if;

    begin

        perform public.finalize_recipe_image_upload(
            r2, v_id, 'Expired audit image'
        );

        raise exception 'Expired reservation finalized';

    exception when sqlstate '55000' then

        if sqlerrm <>
            'Recipe image reservation expired or inactive'
        then
            raise;
        end if;

    end;

    raise notice 'WF-S09 PASS';

    -- WF-S10: hourly quota includes finished reservations.
    -- Simulate historical records inside the rollback fixture.

    update cocihub_private.recipe_image_upload_reservations
    set
        state = 'cancelled',
        finished_at = clock_timestamp()
    where requested_by = v_user
      and state = 'reserved';

    v_now := clock_timestamp();

    for n in 1..21 loop

        v_new_id := gen_random_uuid();

        insert into
        cocihub_private.recipe_image_upload_reservations (
            id,
            recipe_id,
            requested_by,
            expected_revision,
            extension,
            image_path,
            state,
            created_at,
            expires_at,
            finished_at
        )
        values (
            v_new_id,
            r4,
            v_user,
            0,
            'png',
            'recipes/' || r4::text ||
                '/main-' || v_new_id::text || '.png',
            'cancelled',
            v_now - interval '10 minutes',
            v_now + interval '10 minutes',
            v_now
        );

    end loop;

    if (
        select count(*)
        from cocihub_private.recipe_image_upload_reservations
        where requested_by = v_user
          and created_at > clock_timestamp() - interval '1 hour'
    ) <> 30 then
        raise exception 'Unexpected hourly quota fixture';
    end if;

    begin

        perform public.reserve_recipe_image_upload(
            r4, '0', 'png'
        );

        raise exception 'Hourly reservation limit bypassed';

    exception when sqlstate 'PT429' then

        if sqlerrm <>
            'Recipe image reservation hourly limit reached'
        then
            raise;
        end if;

    end;

    raise notice 'WF-S10 PASS';

    -- WF-S11: direct attachment cannot bypass finalization.

    begin

        update public.recipes
        set image_path = v_path
        where id = r1;

        raise exception 'Unfinalized attachment accepted';

    exception when sqlstate '22023' then

        if sqlerrm <>
            'Versioned image attachment not authorized'
        then
            raise;
        end if;

    end;

    if public.get_my_recipe_image_snapshot(r1)
        is distinct from v_current
    then
        raise exception 'Direct attachment changed recipe';
    end if;

    raise notice 'WF-S11 PASS';

end;
$audit$;

-- ========================================================
-- WF-S12: POLICY AND LEGACY PUBLICATION PRESERVATION
-- ========================================================

do $audit$
declare
    v_policy record;
    v_expression text;
    v_allowed boolean;
    v_path constant text :=
        'recipes/d4bb659d-a573-47fb-bfff-a00f52160e5a/main-85bd5402-4eca-49ab-9746-f2b3cb03e63c.png';
begin

    if not exists (
        select 1
        from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname = 'recipe_images_reserved_insert'
          and permissive = 'PERMISSIVE'
          and cmd = 'INSERT'
          and roles = array['authenticated']::name[]
          and with_check like '%can_upload_reserved_recipe_image%'
          and with_check like '%object.upload%'
    ) then
        raise exception 'Reserved insert policy missing';
    end if;

    if not exists (
        select 1
        from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname = 'recipe_images_legacy_insert_transition'
          and permissive = 'RESTRICTIVE'
          and cmd = 'INSERT'
          and with_check like '%can_upload_reserved_recipe_image%'
    ) then
        raise exception 'Restrictive insert policy missing';
    end if;

    select *
    into strict v_policy
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'recipe_images_legacy_update_transition';

    if v_policy.permissive <> 'RESTRICTIVE'
       or v_policy.cmd <> 'UPDATE'
       or v_policy.qual is null
       or v_policy.with_check is null
    then
        raise exception 'Overwrite restriction missing';
    end if;

    foreach v_expression in array array[
        v_policy.qual,
        v_policy.with_check
    ]
    loop

        execute format(
            'select (%s)
             from (values ($1::text, $2::text))
             as fixture(bucket_id, name)',
            v_expression
        )
        into v_allowed
        using 'recipe-images', v_path;

        if v_allowed is distinct from false then
            raise exception 'Versioned overwrite authorized';
        end if;

    end loop;

    if not exists (
        select 1
        from pg_constraint
        where conrelid = 'public.recipes'::regclass
          and conname = 'recipes_public_required_fields_check'
          and convalidated
          and pg_get_constraintdef(oid)
              like '%/main(-[0-9a-f]{8}%'
    ) then
        raise exception 'Publication constraint not updated';
    end if;

    if exists (
        select 1
        from storage.objects o
        join cocihub_private.recipe_image_upload_reservations q
          on q.image_path = o.name
        where o.bucket_id = 'recipe-images'
    ) then
        raise exception 'Unexpected physical upload metadata';
    end if;

    perform public.assert_recipe_is_ready_for_publication(
        '79069dfa-9522-4f4c-ac59-f238766426e2'
    );

    raise notice 'WF-S12 PASS';

end;
$audit$;
