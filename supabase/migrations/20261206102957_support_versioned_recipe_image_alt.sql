-- Audit 14: ALT updates for existing versioned recipe images.
-- Preserve authorization, row locking and revision checking.
-- No new attachment or upload permissions.

do $patch$
declare

    v_source text;

    v_anchor constant text := $anchor$
    perform public.update_my_recipe_image(
        p_recipe_id,
        p_image_path,
        p_image_alt
    );
$anchor$;

    v_replacement constant text := $replacement$
    -- Existing versioned paths may update ALT without
    -- passing through the legacy fixed-path validator.
    -- The preceding revision and path checks still apply.

    if p_image_path is not null
       and split_part(p_image_path, '/', 3) like 'main-%'
    then

        perform cocihub_private.assert_recipe_image_metadata(
            p_recipe_id,
            p_image_path
        );

        if p_image_alt is null
           or char_length(btrim(p_image_alt))
                not between 3 and 180
        then
            raise exception
                'Recipe image alt must contain between 3 and 180 characters'
                using errcode = '22023';
        end if;

        update public.recipes
        set image_alt = btrim(p_image_alt)
        where id = p_recipe_id;

    else

        perform public.update_my_recipe_image(
            p_recipe_id,
            p_image_path,
            p_image_alt
        );

    end if;
$replacement$;

begin

    v_source := pg_get_functiondef(
        'public.update_my_recipe_image_if_version(uuid,text,text,text)'::regprocedure
    );

    if md5(v_source) <>
        'f0bb3b753869755e1fe8fc15af8c7264'
    then
        raise exception 'Unexpected conditional image RPC baseline';
    end if;

    if length(v_source) -
       length(replace(v_source, v_anchor, ''))
       <> length(v_anchor)
    then
        raise exception 'Unexpected conditional editing anchor';
    end if;

    execute replace(
        v_source,
        v_anchor,
        v_replacement
    );

end;
$patch$;

notify pgrst, 'reload schema';
