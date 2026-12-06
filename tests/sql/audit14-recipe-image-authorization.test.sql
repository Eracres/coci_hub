-- CociHub-TEST only.
-- Requires explicit rollback wrapper.
-- No actual Auth user, session or Storage object creation.

do $audit$
declare

    v_user constant uuid :=
        '3cb8c54b-0238-4e8d-bf42-fe7cd8aac55c';

    v_recipe constant uuid :=
        'd4bb659d-a573-47fb-bfff-a00f52160e5a';

    v_path text :=
        'recipes/' || v_recipe::text ||
        '/main-' || gen_random_uuid()::text || '.png';

    v_session uuid := gen_random_uuid();

    v_object uuid := gen_random_uuid();

    v_claim jsonb;
    v_token uuid;
    v_event jsonb;
    v_result jsonb;

    v_now timestamptz;
    v_updated_at timestamptz;

    v_role text;

    v_policy record;

begin

    if current_user <> 'postgres'
       or to_regclass(
           'pg_temp.audit14_authorization_test_guard'
       ) is null
    then
        raise exception 'Expected rollback test wrapper';
    end if;

    -- RCA-S01: isolated role and minimal permissions.

    if not exists (
        select 1
        from pg_roles
        where rolname =
            'cocihub_recipe_cleanup_worker'
          and not rolcanlogin
          and not rolinherit
          and not rolsuper
          and not rolcreatedb
          and not rolcreaterole
          and not rolreplication
          and not rolbypassrls
    ) then
        raise exception 'Unexpected cleanup worker privileges';
    end if;

    if not pg_has_role(
        'authenticator',
        'cocihub_recipe_cleanup_worker',
        'MEMBER'
    )
    or pg_has_role(
        'cocihub_recipe_cleanup_worker',
        'authenticated',
        'MEMBER'
    )
    or pg_has_role(
        'cocihub_recipe_cleanup_worker',
        'cocihub_cleanup_worker',
        'MEMBER'
    )
    or pg_has_role(
        'cocihub_recipe_cleanup_worker',
        'service_role',
        'MEMBER'
    )
    then
        raise exception 'Unexpected worker role membership';
    end if;

    if not has_table_privilege(
        'cocihub_recipe_cleanup_worker',
        'storage.objects',
        'SELECT'
    )
    or not has_table_privilege(
        'cocihub_recipe_cleanup_worker',
        'storage.objects',
        'DELETE'
    )
    or has_table_privilege(
        'cocihub_recipe_cleanup_worker',
        'storage.objects',
        'INSERT,UPDATE,TRUNCATE'
    )
    or has_table_privilege(
        'cocihub_recipe_cleanup_worker',
        'public.recipes',
        'INSERT,UPDATE,DELETE'
    )
    then
        raise exception 'Unexpected worker table grants';
    end if;

    raise notice 'RCA-S01 PASS';

    -- RCA-S02: private identity and permit protection.

    if exists (
        select 1
        from cocihub_recipe_cleanup_auth.worker_identity
    ) or exists (
        select 1
        from cocihub_recipe_cleanup_auth.storage_permit
    ) then
        raise exception 'Unexpected initial worker activation';
    end if;

    if (
        select count(*)
        from pg_class c
        where c.oid in (
            'cocihub_recipe_cleanup_auth.worker_identity'::regclass,
            'cocihub_recipe_cleanup_auth.storage_permit'::regclass
        )
          and c.relrowsecurity
          and pg_get_userbyid(c.relowner) = 'postgres'
    ) <> 2 then
        raise exception 'Private registry RLS missing';
    end if;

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
            'cocihub_recipe_cleanup_auth.storage_permit',
            'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'
        )
        or has_function_privilege(
            v_role,
            'cocihub_recipe_cleanup_auth.authorize_recipe_image_cleanup(text,uuid,uuid)',
            'EXECUTE'
        ) then
            raise exception 'Private authorization exposed to %',
                v_role;
        end if;

        if v_role <>
            'cocihub_recipe_cleanup_worker'
        and has_function_privilege(
            v_role,
            'public.can_cleanup_reserved_recipe_object(text,text,uuid,text,timestamptz)',
            'EXECUTE'
        ) then
            raise exception 'Storage predicate exposed to %',
                v_role;
        end if;

    end loop;

    if not has_function_privilege(
        'supabase_auth_admin',
        'public.recipe_image_access_token_hook(jsonb)',
        'EXECUTE'
    ) or not has_table_privilege(
        'supabase_auth_admin',
        'cocihub_recipe_cleanup_auth.worker_identity',
        'SELECT'
    ) then
        raise exception 'Auth Hook permissions unavailable';
    end if;

    raise notice 'RCA-S02 PASS';

    -- RCA-S03: ordinary authentication preserved.

    v_event := jsonb_build_object(
        'user_id', v_user,
        'authentication_method', 'password',
        'claims', jsonb_build_object(
            'sub', v_user,
            'role', 'authenticated',
            'session_id', v_session
        )
    );

    if public.recipe_image_access_token_hook(
        v_event
    ) is distinct from v_event then
        raise exception 'Ordinary authentication modified';
    end if;

    -- Temporary identity registration only.
    -- No actual Auth account or JWT is created.

    insert into
        cocihub_recipe_cleanup_auth.worker_identity (
            user_id,
            enabled
        )
    values (
        v_user,
        false
    );

    begin

        perform public.recipe_image_access_token_hook(
            v_event
        );

        raise exception 'Disabled identity authenticated';

    exception when raise_exception then

        if sqlerrm <>
            'Main recipe cleanup identity is disabled'
        then
            raise;
        end if;

    end;

    raise notice 'RCA-S03 PASS';

    -- RCA-S04: restricted technical authentication.

    update cocihub_recipe_cleanup_auth.worker_identity
    set enabled = true
    where singleton;

    v_result :=
        public.recipe_image_access_token_hook(v_event);

    if v_result is distinct from jsonb_set(
        v_event,
        '{claims,role}',
        to_jsonb('cocihub_recipe_cleanup_worker'::text),
        false
    ) then
        raise exception 'Unexpected technical JWT contract';
    end if;

    begin

        perform public.recipe_image_access_token_hook(
            jsonb_set(
                v_event,
                '{claims,sub}',
                to_jsonb(gen_random_uuid()::text),
                false
            )
        );

        raise exception 'Mismatched subject accepted';

    exception when raise_exception then

        if sqlerrm <>
            'Invalid main recipe cleanup authentication'
        then
            raise;
        end if;

    end;

    begin

        perform public.recipe_image_access_token_hook(
            jsonb_set(
                v_event,
                '{authentication_method}',
                '"oauth"'::jsonb,
                false
            )
        );

        raise exception 'Unexpected authentication method accepted';

    exception when raise_exception then

        if sqlerrm <>
            'Invalid main recipe cleanup authentication'
        then
            raise;
        end if;

    end;

    raise notice 'RCA-S04 PASS';

    -- RCA-S05: scoped authorization requires a real session.

    perform cocihub_private.enqueue_recipe_image_cleanup(
        v_recipe,
        v_path,
        'orphan_detected',
        false
    );

    v_now := clock_timestamp();

    update cocihub_private.recipe_image_cleanup_queue
    set
        first_queued_at = v_now - interval '2 hours',
        last_queued_at = v_now - interval '2 hours',
        not_before = v_now - interval '1 hour'
    where image_path = v_path;

    v_claim :=
        cocihub_private.claim_recipe_image_cleanup(
            v_path
        );

    v_token := (v_claim->>'token')::uuid;

    if v_token is null then
        raise exception 'Expected synthetic claim unavailable';
    end if;

    begin

        perform
            cocihub_recipe_cleanup_auth.authorize_recipe_image_cleanup(
                v_path,
                v_token,
                v_session
            );

        raise exception 'Nonexistent Auth session authorized';

    exception when insufficient_privilege then

        if sqlerrm <>
            'Recipe cleanup session unavailable'
        then
            raise;
        end if;

    end;

    if exists (
        select 1
        from cocihub_recipe_cleanup_auth.storage_permit
    ) then
        raise exception 'Invalid authorization created a permit';
    end if;

    raise notice 'RCA-S05 PASS';

    -- RCA-S06: exact permit binding.
    -- Synthetic owner-only fixture, not a real permit.

    v_now := clock_timestamp();
    v_updated_at := v_now - interval '2 hours';

    insert into
        cocihub_recipe_cleanup_auth.storage_permit (
            image_path,
            claim_token,
            user_id,
            session_id,
            object_id,
            object_owner_id,
            object_updated_at,
            issued_at,
            expires_at
        )
    values (
        v_path,
        v_token,
        v_user,
        v_session,
        v_object,
        v_user::text,
        v_updated_at,
        v_now,
        v_now + interval '45 seconds'
    );

    perform set_config(
        'request.jwt.claim.sub',
        v_user::text,
        true
    );

    perform set_config(
        'request.jwt.claims',
        (v_result->'claims')::text,
        true
    );

    if public.can_cleanup_reserved_recipe_object(
        'recipe-images',
        v_path,
        v_object,
        v_user::text,
        v_updated_at
    ) is distinct from true then
        raise exception 'Exact synthetic permit rejected';
    end if;

    if public.can_cleanup_reserved_recipe_object(
        'recipe-comment-images',
        v_path,
        v_object,
        v_user::text,
        v_updated_at
    ) is distinct from false

    or public.can_cleanup_reserved_recipe_object(
        'recipe-images',
        v_path || '.extra',
        v_object,
        v_user::text,
        v_updated_at
    ) is distinct from false

    or public.can_cleanup_reserved_recipe_object(
        'recipe-images',
        v_path,
        gen_random_uuid(),
        v_user::text,
        v_updated_at
    ) is distinct from false

    or public.can_cleanup_reserved_recipe_object(
        'recipe-images',
        v_path,
        v_object,
        gen_random_uuid()::text,
        v_updated_at
    ) is distinct from false

    or public.can_cleanup_reserved_recipe_object(
        'recipe-images',
        v_path,
        v_object,
        v_user::text,
        v_updated_at + interval '1 second'
    ) is distinct from false

    then
        raise exception 'Permit escaped its object scope';
    end if;

    perform set_config(
        'request.jwt.claims',
        jsonb_set(
            v_result->'claims',
            '{session_id}',
            to_jsonb(gen_random_uuid()::text)
        )::text,
        true
    );

    if public.can_cleanup_reserved_recipe_object(
        'recipe-images',
        v_path,
        v_object,
        v_user::text,
        v_updated_at
    ) is distinct from false then
        raise exception 'Foreign session authorized';
    end if;

    perform set_config(
        'request.jwt.claims',
        (v_result->'claims')::text,
        true
    );

    raise notice 'RCA-S06 PASS';

    -- RCA-S07: expiration and claim invalidation.

    update cocihub_recipe_cleanup_auth.worker_identity
    set enabled = false
    where singleton;

    if public.can_cleanup_reserved_recipe_object(
        'recipe-images',
        v_path,
        v_object,
        v_user::text,
        v_updated_at
    ) is distinct from false then
        raise exception 'Disabled worker retained authorization';
    end if;

    update cocihub_recipe_cleanup_auth.worker_identity
    set enabled = true
    where singleton;

    v_now := clock_timestamp();

    update cocihub_recipe_cleanup_auth.storage_permit
    set
        issued_at = v_now - interval '60 seconds',
        expires_at = v_now - interval '15 seconds'
    where singleton;

    if public.can_cleanup_reserved_recipe_object(
        'recipe-images',
        v_path,
        v_object,
        v_user::text,
        v_updated_at
    ) is distinct from false then
        raise exception 'Expired permit retained authorization';
    end if;

    v_now := clock_timestamp();

    update cocihub_recipe_cleanup_auth.storage_permit
    set
        issued_at = v_now,
        expires_at = v_now + interval '45 seconds'
    where singleton;

    perform cocihub_private.finish_recipe_image_cleanup(
        v_path,
        v_token,
        'storage_error'
    );

    if public.can_cleanup_reserved_recipe_object(
        'recipe-images',
        v_path,
        v_object,
        v_user::text,
        v_updated_at
    ) is distinct from false then
        raise exception 'Finished claim retained authorization';
    end if;

    raise notice 'RCA-S07 PASS';

    -- Validate the actual restrictive Storage policy.

    select *
    into strict v_policy
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'main_recipe_cleanup_worker_guard';

    if v_policy.permissive <> 'RESTRICTIVE'
       or v_policy.cmd <> 'ALL'
       or v_policy.roles is distinct from
           array['cocihub_recipe_cleanup_worker']::name[]
       or v_policy.with_check is distinct from 'false'
       or v_policy.qual not like '%object.delete_many%'
       or v_policy.qual not like
           '%can_cleanup_reserved_recipe_object%'
       or v_policy.qual not like '%recipe-images%'
    then
        raise exception 'Unexpected Storage guard';
    end if;

    -- Leave no active permit in the fixture.

    delete from
        cocihub_recipe_cleanup_auth.storage_permit;

end;
$audit$;

-- RCA-S08: actual worker role cannot see existing objects
-- without a valid operation-specific permit.

set local role cocihub_recipe_cleanup_worker;

do $audit$
begin

    if current_user <>
        'cocihub_recipe_cleanup_worker'
    then
        raise exception 'Unexpected worker execution role';
    end if;

    if exists (
        select 1 from storage.objects
    ) then
        raise exception 'Unscoped Storage visibility detected';
    end if;

    raise notice 'RCA-S08 PASS';

end;
$audit$;

reset role;
