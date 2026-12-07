-- CociHub TEST only.
-- Execute inside an explicit rollback transaction.

do $audit$
declare

    v_recipe constant uuid :=
        'bac7f744-6631-4089-ba1e-62b98932b32a';

    v_admin uuid;
    v_author uuid;
    v_user uuid;

    v_path text;
    v_alt text;

    v_legacy record;
    v_role text;

    v_snapshot jsonb;
    v_reservation jsonb;

begin

    if current_user <> 'postgres'

       or to_regclass(
           'pg_temp.audit14_retirement_test_guard'
       ) is null

    then

        raise exception 'Expected rollback test wrapper';

    end if;

    select
        r.author_id,
        u.requested_by,
        r.image_path,
        r.image_alt

    into strict
        v_author,
        v_admin,
        v_path,
        v_alt

    from public.recipes r

    join cocihub_private.recipe_image_upload_reservations u
      on u.recipe_id = r.id
     and u.image_path = r.image_path

    join public.profiles p
      on p.id = u.requested_by

    where r.id = v_recipe
      and r.status = 'draft'
      and r.image_revision = 7
      and u.state = 'finalized'
      and p.role = 'admin'
      and u.requested_by <> r.author_id;


    -- RET-S01: no externally accessible legacy image RPC.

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

        if has_function_privilege(
            v_role,
            'public.update_my_recipe_image(uuid,text,text)',
            'EXECUTE'
        ) then
            raise exception 'Legacy RPC exposed: %', v_role;
        end if;

    end loop;

    if not has_function_privilege(
        'authenticated',
        'public.update_my_recipe_image_if_version(uuid,text,text,text)',
        'EXECUTE'
    ) then
        raise exception 'Conditional image RPC unavailable';
    end if;

    raise notice 'RET-S01 PASS';


    -- RET-S02: no direct metadata update permissions.

    foreach v_role in array array[
        'anon',
        'authenticated'
    ]
    loop

        if has_column_privilege(
            v_role,
            'public.recipes',
            'image_path',
            'UPDATE'
        )

        or has_column_privilege(
            v_role,
            'public.recipes',
            'image_alt',
            'UPDATE'
        )

        then
            raise exception 'Direct image updates exposed';
        end if;

    end loop;

    raise notice 'RET-S02 PASS';


    -- RET-S03: versioned upload policy only.

    if not exists (
        select 1
        from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname =
              'recipe_images_legacy_insert_transition'
          and permissive = 'RESTRICTIVE'
          and cmd = 'INSERT'
          and with_check like
              '%can_upload_reserved_recipe_image(name)%'
          and with_check not like '%main%'
    ) then
        raise exception 'Reserved-only upload policy missing';
    end if;

    raise notice 'RET-S03 PASS';


    -- RET-S04: restrictive update/delete policies.

    if (
        select count(*)
        from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and permissive = 'RESTRICTIVE'
          and (
              (
                  policyname =
                      'recipe_images_legacy_update_transition'
                  and cmd = 'UPDATE'
                  and qual =
                      '(bucket_id <> ''recipe-images''::text)'
                  and with_check =
                      '(bucket_id <> ''recipe-images''::text)'
              )
              or (
                  policyname =
                      'recipe_images_block_attached_delete'
                  and cmd = 'DELETE'
                  and qual =
                      '(bucket_id <> ''recipe-images''::text)'
              )
          )
    ) <> 2 then
        raise exception 'Direct Storage mutation policy exposed';
    end if;

    if not exists (
        select 1
        from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname =
              'main_recipe_cleanup_worker_guard'
          and permissive = 'RESTRICTIVE'
    ) then
        raise exception 'Technical worker policy missing';
    end if;

    raise notice 'RET-S04 PASS';


    -- RET-S05: even privileged direct legacy attachment
    -- cannot establish a new fixed-path reference.

    begin

        update public.recipes
        set image_path =
            'recipes/' || v_recipe::text || '/main.jpg'
        where id = v_recipe;

        raise exception 'Legacy attachment accepted';

    exception when insufficient_privilege then

        if sqlerrm <>
            'Legacy recipe image attachment disabled'
        then
            raise;
        end if;

    end;

    raise notice 'RET-S05 PASS';


    -- RET-S06: direct image mutation denied to both
    -- the administrator and the recipe owner.

    foreach v_user in array array[
        v_admin,
        v_author
    ]
    loop

        perform set_config(
            'request.jwt.claim.sub',
            v_user::text,
            true
        );

        perform set_config(
            'request.jwt.claims',
            jsonb_build_object(
                'sub', v_user,
                'role', 'authenticated'
            )::text,
            true
        );

        execute 'set local role authenticated';

        begin

            update public.recipes
            set image_path = null
            where id = v_recipe;

            raise exception 'Direct mutation accepted';

        exception when insufficient_privilege then
            null;
        end;

        begin

            perform public.update_my_recipe_image(
                v_recipe,
                null,
                null
            );

            raise exception 'Legacy RPC invocation accepted';

        exception when insufficient_privilege then
            null;
        end;

        execute 'reset role';

    end loop;

    raise notice 'RET-S06 PASS';


    -- RET-S07: existing versioned ALT editing still works.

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

    execute 'set local role authenticated';

    v_snapshot :=
        public.update_my_recipe_image_if_version(
            v_recipe,
            '7',
            v_path,
            'Ensayo ALT posterior a retirada'
        );

    if v_snapshot->>'revision'
           is distinct from '8'

       or v_snapshot->>'imagePath'
           is distinct from v_path

       or v_snapshot->>'imageAlt'
           is distinct from
               'Ensayo ALT posterior a retirada'

    then
        raise exception 'Conditional ALT editing broken';
    end if;

    execute 'reset role';

    raise notice 'RET-S07 PASS';


    -- RET-S08: preserve existing legacy images and
    -- their conditional ALT editing functionality.

    select
        r.id,
        r.image_path,
        r.image_revision

    into strict v_legacy

    from public.recipes r

    join storage.objects o
      on o.bucket_id = 'recipe-images'
     and o.name = r.image_path

    where r.status <> 'pending_review'
      and split_part(r.image_path, '/', 3)
          ~ '^main[.](jpg|jpeg|png|webp)$'

    order by r.id
    limit 1;

    execute 'set local role authenticated';

    v_snapshot :=
        public.get_my_recipe_image_snapshot(
            v_legacy.id
        );

    if v_snapshot->>'imagePath'
           is distinct from v_legacy.image_path
    then
        raise exception 'Existing legacy image unavailable';
    end if;

    v_snapshot :=
        public.update_my_recipe_image_if_version(
            v_legacy.id,
            v_legacy.image_revision::text,
            v_legacy.image_path,
            'Ensayo ALT de imagen legacy retirada'
        );

    if v_snapshot->>'imagePath'
           is distinct from v_legacy.image_path

       or v_snapshot->>'revision'
           is distinct from
               (v_legacy.image_revision + 1)::text

    then
        raise exception 'Legacy ALT compatibility broken';
    end if;

    execute 'reset role';

    raise notice 'RET-S08 PASS';


    -- RET-S09: reserved upload authorization preserved.
    -- Temporary activation inside rollback only.

    update cocihub_private.recipe_image_workflow_control
    set enabled = true
    where singleton;

    execute 'set local role authenticated';

    v_reservation :=
        public.reserve_recipe_image_upload(
            v_recipe,
            '8',
            'jpg'
        );

    if public.can_upload_reserved_recipe_image(
        v_reservation->>'imagePath'
    ) is distinct from true then
        raise exception 'Reserved upload authorization broken';
    end if;

    execute 'reset role';

    raise notice 'RET-S09 PASS';


    -- RET-S10: administrative recipe deletion delegates
    -- physical cleanup to the persistent queue.

    declare
        v_title text;
    begin

        select title
        into strict v_title
        from public.recipes
        where id = v_recipe;

        execute 'set local role authenticated';

        perform public.delete_recipe(
            v_recipe,
            v_title
        );

        execute 'reset role';

        if exists (
            select 1
            from public.recipes
            where id = v_recipe
        )

        or not exists (
            select 1
            from cocihub_private.recipe_image_cleanup_queue
            where recipe_id = v_recipe
              and image_path = v_path
              and reason = 'recipe_deleted'
              and status = 'pending'
        )

        or not exists (
            select 1
            from storage.objects
            where bucket_id = 'recipe-images'
              and name = v_path
        )

        then
            raise exception 'Transactional deletion integration broken';
        end if;

    end;

    raise notice 'RET-S10 PASS';

    raise notice 'LEGACY RETIREMENT ACCEPTANCE: 10/10 PASS';

end;
$audit$;
