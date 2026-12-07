-- CociHub TEST only.
-- Execute within an explicit rollback transaction.
-- No actual Storage API calls.

do $audit$
declare

    v_recipe constant uuid :=
        'bac7f744-6631-4089-ba1e-62b98932b32a';

    v_path constant text :=
        'recipes/bac7f744-6631-4089-ba1e-62b98932b32a/main-ccd02fbb-341a-44c6-8098-8e9f9077cdc1.jpg';

    v_alt constant text :=
        'Fotografía de ensayo administrativo actualizada';

    v_admin uuid;
    v_author uuid;
    v_reservation jsonb;
    v_reserved_path text;
    v_reservation_id uuid;
    v_snapshot jsonb;

begin

    if current_user <> 'postgres'
       or to_regclass(
           'pg_temp.audit14_moderation_test_guard'
       ) is null
    then
        raise exception 'Expected rollback test wrapper';
    end if;

    -- Validate the accepted administrative fixture.

    select r.author_id, u.requested_by
    into strict v_author, v_admin
    from public.recipes r
    join cocihub_private.recipe_image_upload_reservations u
      on u.recipe_id = r.id
     and u.image_path = r.image_path
    join public.profiles p
      on p.id = u.requested_by
    where r.id = v_recipe
      and r.status = 'draft'
      and r.image_revision = 7
      and r.image_path = v_path
      and r.image_alt = v_alt
      and u.state = 'finalized'
      and p.role = 'admin'
      and u.requested_by <> r.author_id;

    -- MOD-S01: private helper not exposed.

    if has_function_privilege(
        'authenticated',
        'cocihub_private.lock_recipe_for_image_edit(uuid)',
        'EXECUTE'
    ) or has_function_privilege(
        'anon',
        'cocihub_private.lock_recipe_for_image_edit(uuid)',
        'EXECUTE'
    ) then
        raise exception 'Private image lock exposed';
    end if;

    raise notice 'MOD-S01 PASS';

    -- Temporary activation inside this transaction only.

    update cocihub_private.recipe_image_workflow_control
    set enabled = true
    where singleton;

    -- Simulate the authenticated administrator.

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

    -- MOD-S02: valid administrative snapshot.

    v_snapshot :=
        public.get_my_recipe_image_snapshot(v_recipe);

    if v_snapshot->>'revision' <> '7'
       or v_snapshot->>'imagePath'
          is distinct from v_path
    then
        raise exception 'Unexpected administrative snapshot';
    end if;

    raise notice 'MOD-S02 PASS';

    -- MOD-S03: draft reservation remains available.

    v_reservation :=
        public.reserve_recipe_image_upload(
            v_recipe,
            '7',
            'jpg'
        );

    v_reserved_path :=
        v_reservation->>'imagePath';

    v_reservation_id :=
        (v_reservation->>'reservationId')::uuid;

    if v_reservation_id is null
       or public.can_upload_reserved_recipe_image(
           v_reserved_path
       ) is not true
    then
        raise exception 'Draft reservation not authorized';
    end if;

    raise notice 'MOD-S03 PASS';

    -- Simulate a transition into moderation after reservation.
    -- No actual Auth session or image object is created.

    execute 'reset role';

    update public.recipes
    set status = 'pending_review',
        submitted_at = clock_timestamp(),
        reviewed_at = null,
        reviewed_by = null,
        review_notes = null
    where id = v_recipe;

    execute 'set local role authenticated';

    -- MOD-S04: new reservation rejected.

    begin

        perform public.reserve_recipe_image_upload(
            v_recipe, '7', 'png'
        );

        raise exception 'Pending recipe reservation accepted';

    exception when insufficient_privilege then
        null;
    end;

    raise notice 'MOD-S04 PASS';

    -- MOD-S05: existing reservation cannot authorize upload.

    if public.can_upload_reserved_recipe_image(
        v_reserved_path
    ) is distinct from false
    then
        raise exception 'Pending recipe upload authorized';
    end if;

    raise notice 'MOD-S05 PASS';

    -- MOD-S06: finalization rejected after status transition.

    begin

        perform public.finalize_recipe_image_upload(
            v_recipe,
            v_reservation_id,
            'Imagen de ensayo de moderacion'
        );

        raise exception 'Pending recipe finalization accepted';

    exception when insufficient_privilege then
        null;
    end;

    raise notice 'MOD-S06 PASS';

    -- MOD-S07: ALT editing rejected.

    begin

        perform public.update_my_recipe_image_if_version(
            v_recipe,
            '7',
            v_path,
            'ALT no autorizado durante revision'
        );

        raise exception 'Pending recipe ALT modification accepted';

    exception when insufficient_privilege then
        null;
    end;

    raise notice 'MOD-S07 PASS';

    -- MOD-S08: conditional detachment rejected.

    begin

        perform public.update_my_recipe_image_if_version(
            v_recipe,
            '7',
            null,
            null
        );

        raise exception 'Pending recipe detachment accepted';

    exception when insufficient_privilege then
        null;
    end;

    raise notice 'MOD-S08 PASS';

    -- MOD-S09: legacy RPC cannot bypass moderation.

    begin

        perform public.update_my_recipe_image(
            v_recipe,
            null,
            null
        );

        raise exception 'Legacy moderation bypass accepted';

    exception when insufficient_privilege then
        null;
    end;

    raise notice 'MOD-S09 PASS';

    execute 'reset role';

    -- MOD-S10: direct database write rejected by trigger.

    begin

        update public.recipes
        set image_path = null,
            image_alt = null
        where id = v_recipe;

        raise exception 'Direct image mutation accepted';

    exception when insufficient_privilege then

        if sqlerrm <>
            'Recipe image cannot change during review'
        then
            raise;
        end if;

    end;

    raise notice 'MOD-S10 PASS';

    -- MOD-S11: original image state remains intact.

    if not exists (
        select 1
        from public.recipes
        where id = v_recipe
          and image_revision = 7
          and image_path = v_path
          and image_alt = v_alt
    ) then
        raise exception 'Image state unexpectedly changed';
    end if;

    raise notice 'MOD-S11 PASS';

    -- MOD-S12: ordinary owner is also blocked during review.

    perform set_config(
        'request.jwt.claim.sub',
        v_author::text,
        true
    );

    perform set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', v_author,
            'role', 'authenticated'
        )::text,
        true
    );

    execute 'set local role authenticated';

    begin

        perform public.update_my_recipe_image_if_version(
            v_recipe,
            '7',
            v_path,
            'Cambio de autor durante revision'
        );

        raise exception 'Owner moderation bypass accepted';

    exception when insufficient_privilege then
        null;
    end;

    raise notice 'MOD-S12 PASS';

    execute 'reset role';

    raise notice 'MODERATION ACCEPTANCE: 12/12 PASS';

end;
$audit$;
