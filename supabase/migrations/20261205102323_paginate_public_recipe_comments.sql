-- Audit 13: bounded public comment pagination.

do $$
begin
    if md5(pg_get_functiondef(
        'public.get_recipe_comments(uuid)'::regprocedure
    )) <> '6bcdbd077e779f90991dad918852136b' then
        raise exception 'Unexpected legacy comment RPC';
    end if;
end;
$$;

create index recipe_comments_visible_cursor_idx
on public.recipe_comments (
    recipe_id,
    created_at desc,
    id desc
)
where is_hidden = false;

create function public.get_recipe_comments_page(
    p_recipe_id uuid,
    p_before_created_at timestamptz default null,
    p_before_id uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
    v_result jsonb;
begin
    if (
        (p_before_created_at is null)
        <>
        (p_before_id is null)
    ) then
        raise exception 'Incomplete comment cursor'
            using errcode = '22023';
    end if;

    if p_before_created_at is not null
       and not isfinite(p_before_created_at) then
        raise exception 'Invalid comment cursor timestamp'
            using errcode = '22023';
    end if;

    with page_rows as materialized (
        select
            c.id as comment_id,
            c.user_id as author_id,
            coalesce(
                nullif(trim(p.display_name), ''),
                'Usuario'
            )::text as author_display_name,
            p.avatar_url as author_avatar_url,
            c.body,
            c.image_paths,
            c.created_at,
            c.updated_at,
            (c.user_id = auth.uid()) as is_own
        from public.recipe_comments c
        join public.profiles p
            on p.id = c.user_id
        join public.recipes r
            on r.id = c.recipe_id
        where c.recipe_id = p_recipe_id
          and r.status = 'published'::public.recipe_status
          and c.is_hidden = false
          and (
              p_before_created_at is null
              or (c.created_at, c.id)
                 < (p_before_created_at, p_before_id)
          )
        order by c.created_at desc, c.id desc
        limit 11
    ),
    displayed as materialized (
        select *
        from page_rows
        order by created_at desc, comment_id desc
        limit 10
    )
    select jsonb_build_object(
        'comments',
        coalesce((
            select jsonb_agg(
                to_jsonb(d)
                order by d.created_at desc, d.comment_id desc
            )
            from displayed d
        ), '[]'::jsonb),

        'totalCount',
        (
            select count(*)
            from public.recipe_comments c
            join public.recipes r
                on r.id = c.recipe_id
            where c.recipe_id = p_recipe_id
              and r.status = 'published'::public.recipe_status
              and c.is_hidden = false
        ),

        'hasMore',
        (select count(*) > 10 from page_rows),

        'nextCursor',
        case
            when (select count(*) > 10 from page_rows)
            then (
                select jsonb_build_object(
                    'createdAt', d.created_at,
                    'id', d.comment_id
                )
                from displayed d
                order by d.created_at, d.comment_id
                limit 1
            )
            else null
        end
    )
    into v_result;

    return v_result;
end;
$function$;

alter function public.get_recipe_comments_page(
    uuid, timestamptz, uuid
) owner to postgres;

revoke all on function public.get_recipe_comments_page(
    uuid, timestamptz, uuid
) from public,
    anon,
    authenticated,
    service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker;

grant execute on function public.get_recipe_comments_page(
    uuid, timestamptz, uuid
) to anon, authenticated;

-- Preserve the existing RPC signature, owner and ACL.
-- Add deterministic ordering and a hard response limit.

do $$
declare
    v_source text;
    v_old constant text :=
        'recipe_comment.created_at desc;';
    v_new constant text :=
        'recipe_comment.created_at desc, recipe_comment.id desc limit 10;';
begin
    v_source := pg_get_functiondef(
        'public.get_recipe_comments(uuid)'::regprocedure
    );

    if (
        length(v_source)
        - length(replace(v_source, v_old, ''))
    ) <> length(v_old) then
        raise exception 'Unexpected legacy RPC ordering';
    end if;

    execute replace(v_source, v_old, v_new);
end;
$$;

notify pgrst, 'reload schema';
