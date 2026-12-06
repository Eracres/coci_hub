-- CociHub-TEST only.
-- Execute in an explicit rollback transaction.
-- No Storage metadata or physical object changes.

do $audit$
begin

    if current_user <> 'postgres'
       or to_regclass(
           'pg_temp.audit14_versioned_editing_guard'
       ) is null
    then
        raise exception 'Expected rollback test wrapper';
    end if;

    if not exists (
        select 1
        from pg_proc
        where oid =
            'public.update_my_recipe_image_if_version(uuid,text,text,text)'::regprocedure
          and prosecdef
          and pg_get_userbyid(proowner) = 'postgres'
          and 'search_path=""' = any(proconfig)
    )
    or not has_function_privilege(
        'authenticated',
        'public.update_my_recipe_image_if_version(uuid,text,text,text)',
        'EXECUTE'
    )
    or has_function_privilege(
        'anon',
        'public.update_my_recipe_image_if_version(uuid,text,text,text)',
        'EXECUTE'
    )
    then
        raise exception 'Unexpected conditional RPC permissions';
    end if;

    if strpos(
        pg_get_functiondef(
            'public.update_my_recipe_image_if_version(uuid,text,text,text)'::regprocedure
        ),
        'perform cocihub_private.assert_recipe_image_metadata('
    ) = 0
    then
        raise exception 'Versioned metadata validation missing';
    end if;

    raise notice 'VEDIT-S01 PASS';

end;
$audit$;

select set_config(
    'request.jwt.claim.sub',
    'f1743d23-064a-452f-bf57-7e64b42d3cc8',
    true
);

select set_config(
    'request.jwt.claims',
    '{"sub":"f1743d23-064a-452f-bf57-7e64b42d3cc8","role":"authenticated"}',
    true
);

set local role authenticated;

do $audit$
declare

    r constant uuid :=
        'd4bb659d-a573-47fb-bfff-a00f52160e5a';

    v_before jsonb;
    v_after jsonb;

    v_path text;

begin

    if public.is_admin() is distinct from true then
        raise exception 'Expected administrative identity';
    end if;

    v_before :=
        public.get_my_recipe_image_snapshot(r);

    v_path := v_before->>'imagePath';

    if v_before->>'revision' is distinct from '0'
       or v_path is null
       or v_before->>'imageAlt' =
          'Audit 14 compatibility ALT test'
    then
        raise exception 'Unexpected image fixture';
    end if;

    v_after :=
        public.update_my_recipe_image_if_version(
            r,
            '0',
            v_path,
            '  Audit 14 compatibility ALT test  '
        );

    if v_after->>'revision' is distinct from '1'
       or v_after->>'imagePath' is distinct from v_path
       or v_after->>'imageAlt' is distinct from
          'Audit 14 compatibility ALT test'
    then
        raise exception 'Legacy ALT update changed behavior';
    end if;

    raise notice 'VEDIT-S02 PASS';

    begin

        perform public.update_my_recipe_image_if_version(
            r,
            '0',
            v_path,
            'Stale alternative text'
        );

        raise exception 'Stale image revision accepted';

    exception when sqlstate 'PT409' then

        if sqlerrm <>
            'Recipe image revision conflict'
        then
            raise;
        end if;

    end;

    begin

        perform public.update_my_recipe_image_if_version(
            r,
            '1',
            'recipes/' || r::text ||
            '/main-' || gen_random_uuid()::text || '.png',
            'Unauthorized new attachment'
        );

        raise exception 'New attachment bypassed reservation';

    exception when sqlstate '22023' then

        if sqlerrm <>
            'New image attachments require reserved workflow'
        then
            raise;
        end if;

    end;

    begin

        perform public.update_my_recipe_image_if_version(
            r,
            '1',
            v_path,
            'x'
        );

        raise exception 'Invalid ALT accepted';

    exception when sqlstate '22023' then

        if sqlerrm <>
            'Recipe image alt must contain between 3 and 180 characters'
        then
            raise;
        end if;

    end;

    if public.get_my_recipe_image_snapshot(r)
        is distinct from v_after
    then
        raise exception 'Rejected request modified recipe';
    end if;

    raise notice 'VEDIT-S03 PASS';

end;
$audit$;

reset role;
