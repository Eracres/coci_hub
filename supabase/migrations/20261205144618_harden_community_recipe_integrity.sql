-- Audit 14: Community recipe integrity.

-- ========================================================
-- MAIN IMAGE METADATA
-- ========================================================

create function cocihub_private.assert_recipe_image_metadata(
    p_recipe_id uuid,
    p_path text
)
returns void
language plpgsql
set search_path = ''
as $$
begin

    if p_path is null or p_path !~ (
        '^recipes/' || p_recipe_id::text ||
        '/main[.](jpg|jpeg|png|webp)$'
    ) then
        raise exception 'Invalid recipe image path'
            using errcode = '22023';
    end if;

    if not exists (
        select 1
        from storage.objects
        where bucket_id = 'recipe-images'
          and name = p_path
    ) then
        raise exception 'Recipe image metadata missing'
            using errcode = '22023';
    end if;

end;
$$;

create function cocihub_private.guard_recipe_image_reference()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

    if new.image_path is not null then
        perform cocihub_private.assert_recipe_image_metadata(
            new.id, new.image_path
        );
    end if;

    return new;

end;
$$;

create trigger recipes_guard_image_reference
before insert or update of image_path
on public.recipes
for each row
execute function cocihub_private.guard_recipe_image_reference();

-- ========================================================
-- PUBLISHED RECIPE REQUIRED FIELDS
-- ========================================================

alter table public.recipes
add constraint recipes_public_required_fields_check
check (
    status <> 'published'
    or (
        title ~ '[^[:space:]]'
        and slug ~ '[^[:space:]]'
        and short_description is not null
        and short_description ~ '[^[:space:]]'
        and image_path is not null
        and image_path ~ (
            '^recipes/' || id::text ||
            '/main[.](jpg|jpeg|png|webp)$'
        )
        and recipe_type_id is not null
        and difficulty is not null
        and base_servings is not null
        and base_servings > 0
        and preparation_minutes is not null
        and preparation_minutes > 0
    )
);

-- ========================================================
-- INGREDIENT PAYLOAD VALIDATION
-- ========================================================

create function cocihub_private.validate_recipe_ingredients_payload(
    p_groups jsonb
)
returns void
language plpgsql
set search_path = ''
as $$
declare
    g jsonb;
    i jsonb;
    items jsonb;
    q numeric;
    total integer := 0;
begin

    if jsonb_typeof(p_groups) is distinct from 'array' then
        raise exception 'Invalid ingredient groups'
            using errcode = '22023';
    end if;

    if jsonb_array_length(p_groups) > 50 then
        raise exception 'Too many ingredient groups'
            using errcode = '22023';
    end if;

    for g in select value from jsonb_array_elements(p_groups)
    loop

        if jsonb_typeof(g) is distinct from 'object'
           or jsonb_typeof(g->'name') is distinct from 'string'
           or coalesce(g->>'name', '') !~ '[^[:space:]]'
        then
            raise exception 'Invalid ingredient group'
                using errcode = '22023';
        end if;

        items := coalesce(g->'ingredients', '[]'::jsonb);

        if jsonb_typeof(items) is distinct from 'array' then
            raise exception 'Invalid ingredient array'
                using errcode = '22023';
        end if;

        total := total + jsonb_array_length(items);

        if total > 500 then
            raise exception 'Too many ingredients'
                using errcode = '22023';
        end if;

        for i in select value from jsonb_array_elements(items)
        loop

            if jsonb_typeof(i) is distinct from 'object'
               or jsonb_typeof(i->'name') is distinct from 'string'
               or coalesce(i->>'name', '') !~ '[^[:space:]]'
               or coalesce(jsonb_typeof(i->'quantity'), 'null')
                    not in ('number', 'null')
               or coalesce(jsonb_typeof(i->'unit'), 'null')
                    not in ('string', 'null')
               or coalesce(jsonb_typeof(i->'notes'), 'null')
                    not in ('string', 'null')
               or coalesce(jsonb_typeof(i->'scalable'), 'null')
                    not in ('boolean', 'null')
            then
                raise exception 'Invalid ingredient entry'
                    using errcode = '22023';
            end if;

            q := (i->>'quantity')::numeric;

            if q is not null and (
                q < 0
                or q >= 10000000
                or q <> trunc(q, 3)
            ) then
                raise exception 'Invalid ingredient quantity'
                    using errcode = '22023';
            end if;

        end loop;

    end loop;

end;
$$;

-- ========================================================
-- STEP PAYLOAD VALIDATION
-- ========================================================

create function cocihub_private.validate_recipe_steps_payload(
    p_steps jsonb
)
returns void
language plpgsql
set search_path = ''
as $$
declare
    s jsonb;
    duration numeric;
    total numeric := 0;
begin

    if jsonb_typeof(p_steps) is distinct from 'array' then
        raise exception 'Invalid recipe steps'
            using errcode = '22023';
    end if;

    if jsonb_array_length(p_steps) > 100 then
        raise exception 'Too many recipe steps'
            using errcode = '22023';
    end if;

    for s in select value from jsonb_array_elements(p_steps)
    loop

        if jsonb_typeof(s) is distinct from 'object'
           or jsonb_typeof(s->'instructions')
                is distinct from 'string'
           or coalesce(s->>'instructions', '') !~ '[^[:space:]]'
           or coalesce(jsonb_typeof(s->'title'), 'null')
                not in ('string', 'null')
           or coalesce(jsonb_typeof(s->'tip'), 'null')
                not in ('string', 'null')
           or coalesce(jsonb_typeof(s->'durationMinutes'), 'null')
                not in ('number', 'null')
        then
            raise exception 'Invalid recipe step'
                using errcode = '22023';
        end if;

        duration := (s->>'durationMinutes')::numeric;

        if duration is not null then

            if duration < 0
               or duration <> trunc(duration)
               or duration > 2147483647
            then
                raise exception 'Invalid step duration'
                    using errcode = '22023';
            end if;

            total := total + duration;

            if total > 2147483647 then
                raise exception 'Total duration exceeds supported range'
                    using errcode = '22023';
            end if;

        end if;

    end loop;

end;
$$;

-- ========================================================
-- PRIVATE HELPER PERMISSIONS
-- ========================================================

revoke all on function
    cocihub_private.assert_recipe_image_metadata(uuid,text),
    cocihub_private.guard_recipe_image_reference(),
    cocihub_private.validate_recipe_ingredients_payload(jsonb),
    cocihub_private.validate_recipe_steps_payload(jsonb)
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker;

-- ========================================================
-- PRESERVE AND EXTEND EXISTING RPC IMPLEMENTATIONS
-- ========================================================

do $patch$
declare
    spec record;
    fn regprocedure;
    src text;
    updated text;
begin

    for spec in
        select * from (
            values
            (
                'public.assert_recipe_is_ready_for_publication(uuid)',
                '4c5a8ca5f5656f0f987ced1424371a8e',
                '  if recipe_row.recipe_type_id',
                E'  perform cocihub_private.assert_recipe_image_metadata(p_recipe_id, recipe_row.image_path);\n\n',
                false
            ),
            (
                'public.replace_recipe_ingredients(uuid,jsonb)',
                '1534c15305d9ed0511faafb6e835634e',
                '  delete from public.ingredient_groups',
                E'  perform cocihub_private.validate_recipe_ingredients_payload(v_groups);\n\n',
                true
            ),
            (
                'public.replace_recipe_steps(uuid,jsonb)',
                '4c886fb72f37ad365079947282a73043',
                '  for step_item in',
                E'  perform cocihub_private.validate_recipe_steps_payload(v_steps);\n\n',
                true
            ),
            (
                'public.update_recipe_classification(uuid,uuid,public.recipe_difficulty,boolean,uuid[],uuid[])',
                '1be4b43c74f6f590ea69f0469365b6e0',
                null,
                null,
                true
            ),
            (
                'public.update_my_recipe_classification(uuid,uuid,public.recipe_difficulty,uuid[],uuid[])',
                'ca7de305de54bc0eab16ff88a068f3f6',
                null,
                null,
                true
            )
        ) as v(signature, expected_md5, anchor, addition, final_check)
    loop

        fn := to_regprocedure(spec.signature);

        if fn is null then
            raise exception 'Missing function: %', spec.signature;
        end if;

        src := pg_get_functiondef(fn);

        if md5(src) <> spec.expected_md5 then
            raise exception 'Unexpected function baseline: %',
                spec.signature;
        end if;

        if spec.anchor is not null then

            if length(src) -
               length(replace(src, spec.anchor, ''))
               <> length(spec.anchor)
            then
                raise exception 'Unexpected function anchor: %',
                    spec.signature;
            end if;

            src := replace(
                src,
                spec.anchor,
                spec.addition || spec.anchor
            );

        end if;

        if spec.final_check then

            updated := regexp_replace(
                src,
                'end;[[:space:]]+[$]function[$][[:space:]]*$',
                E'  if exists (select 1 from public.recipes where id = p_recipe_id and status = ''published'') then\n'
                || E'    perform public.assert_recipe_is_ready_for_publication(p_recipe_id);\n'
                || E'  end if;\nend;\n$function$\n'
            );

            if updated = src then
                raise exception 'Could not extend function: %',
                    spec.signature;
            end if;

            src := updated;

        end if;

        execute src;

    end loop;

end;
$patch$;
