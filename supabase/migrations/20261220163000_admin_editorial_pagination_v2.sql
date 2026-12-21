-- CociHub 16.09.02 B2. TEST FIRST. Verify selected project vvceibaxtpljppibrwyk.
-- Additive read-only RPCs; no existing function, policy, table or data modified.
-- Transaction: any failure rolls back both definitions and grants.
begin;

create function public.admin_get_food_catalog_page_v2(

  p_query text,

  p_status text,

  p_page integer,

  p_selected_id uuid,

  p_page_size integer

)

returns jsonb

language plpgsql

stable

security invoker

set search_path = ''

as $function$

declare

  v_query text;

  v_pattern text;

  v_result jsonb;

begin

  -- Authorization remains explicit even though existing
  -- catalog RLS permits authenticated read access.

  if auth.uid() is null
    or public.is_admin() is not true
  then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  -- Validate direct RPC input.

  if p_status is null

    or p_status not in (
      'all',
      'pending',
      'reviewed',
      'inactive'
    )

  then

    raise exception 'Invalid catalog status'
      using errcode = '22023';

  end if;


  if p_page_size is null or p_page_size not in (5, 8, 12) then
    raise exception 'Invalid catalog page size' using errcode = '22023';
  end if;

  if p_page is null or p_page < 1 then

    raise exception 'Invalid catalog page'
      using errcode = '22023';

  end if;


  if char_length(coalesce(p_query, '')) > 160 then

    raise exception 'Catalog search is too long'
      using errcode = '22023';

  end if;


  v_query := public.normalize_food_term(
    coalesce(p_query, '')
  );


  -- Escape LIKE wildcards and the escape character.
  -- User input is always treated as literal text.

  v_pattern := '%' ||

    replace(
      replace(
        replace(v_query, '!', '!!'),
        '%', '!%'
      ),
      '_', '!_'
    )

    || '%';


  -- All result data is collected within one SQL statement.

  with search_ids as (

    select f.id as food_item_id

    from public.food_items f

    where v_query <> ''

      and f.normalized_name
        like v_pattern escape '!'

    union

    select f.id

    from public.food_items f

    where v_query <> ''

      and f.slug
        like v_pattern escape '!'

    union

    select a.food_item_id

    from public.food_aliases a

    where v_query <> ''

      and a.normalized_alias
        like v_pattern escape '!'

    union

    select k.food_item_id

    from public.food_keywords k

    where v_query <> ''

      and k.normalized_keyword
        like v_pattern escape '!'

    union

    select fa.food_item_id
    from public.food_allergens fa
    join public.allergens a on a.id = fa.allergen_id
    where v_query <> ''
      and (public.normalize_food_term(a.name) like v_pattern escape '!'
        or a.slug like v_pattern escape '!')

  ),

  matched as materialized (

    select
      f.id,
      f.name

    from public.food_items f

    where (

      v_query = ''

      or f.id in (
        select food_item_id
        from search_ids
      )

    )

    and (

      p_status = 'all'

      or (
        p_status = 'pending'
        and f.allergen_reviewed_at is null
      )

      or (
        p_status = 'reviewed'
        and f.allergen_reviewed_at is not null
      )

      or (
        p_status = 'inactive'
        and f.is_active = false
      )

    )

  ),

  totals as (

    select

      count(*) as filtered_total,

      greatest(
        1::bigint,
        (count(*) + p_page_size - 1) / p_page_size
      ) as page_count

    from matched

  ),

  bounds as (

    select

      filtered_total,

      page_count,

      least(
        p_page::bigint,
        page_count
      ) as page_number

    from totals

  ),

  page_rows as materialized (

    select
      m.id,
      m.name

    from matched m

    order by
      m.name,
      m.id

    limit p_page_size

    offset (
      select (page_number - 1) * p_page_size
      from bounds
    )

  ),

  requested_ids as (

    select id
    from page_rows

    union

    select f.id

    from public.food_items f

    where f.id = p_selected_id

  ),

  hydrated as materialized (

    select

      f.id,

      f.name,

      jsonb_build_object(

        'id', f.id,

        'name', f.name,

        'slug', f.slug,

        'isActive', f.is_active,

        'allergenReviewedAt',
          f.allergen_reviewed_at,

        'updatedAt', f.updated_at,

        'aliases', coalesce(

          (
            select jsonb_agg(
              a.alias order by a.alias
            )

            from public.food_aliases a

            where a.food_item_id = f.id
          ),

          '[]'::jsonb

        ),

        'keywords', coalesce(

          (
            select jsonb_agg(
              k.keyword order by k.keyword
            )

            from public.food_keywords k

            where k.food_item_id = f.id
          ),

          '[]'::jsonb

        ),

        'allergenIds', coalesce(

          (
            select jsonb_agg(
              a.allergen_id order by a.allergen_id
            )

            from public.food_allergens a

            where a.food_item_id = f.id
          ),

          '[]'::jsonb

        )

      ) as payload

    from requested_ids requested

    join public.food_items f
      on f.id = requested.id

  ),

  statistics as (

    select

      count(*) as total,

      count(*) filter (
        where allergen_reviewed_at is null
      ) as pending,

      count(*) filter (
        where allergen_reviewed_at is not null
      ) as reviewed,

      count(*) filter (
        where is_active = false
      ) as inactive

    from public.food_items

  )

  select jsonb_build_object(

    'items', coalesce(

      (
        select jsonb_agg(
          h.payload order by h.name, h.id
        )

        from hydrated h

        join page_rows p
          on p.id = h.id
      ),

      '[]'::jsonb

    ),

    'selectedItem', (

      select h.payload

      from hydrated h

      where h.id = p_selected_id

    ),

    'allergens', coalesce(

      (
        select jsonb_agg(

          jsonb_build_object(
            'id', a.id,
            'name', a.name,
            'slug', a.slug,
            'position', a.position
          )

          order by a.position, a.name, a.id

        )

        from public.allergens a
      ),

      '[]'::jsonb

    ),

    'statistics', jsonb_build_object(

      'total', s.total,

      'pending', s.pending,

      'reviewed', s.reviewed,

      'inactive', s.inactive

    ),

    'filteredTotal', b.filtered_total,

    'page', b.page_number,

    'pageSize', p_page_size,

    'pageCount', b.page_count

  )

  into v_result

  from bounds b

  cross join statistics s;


  return v_result;

end;

$function$;


revoke all on function
public.admin_get_food_catalog_page_v2(
  text, text, integer, uuid, integer
)

from public, anon, authenticated, service_role;


grant execute on function
public.admin_get_food_catalog_page_v2(
  text, text, integer, uuid, integer
)

to authenticated;


comment on function
public.admin_get_food_catalog_page_v2(
  text, text, integer, uuid, integer
)

is 'Admin-only paginated food catalog search, global statistics and independent editor selection. P16.09.02 B2; sizes 5, 8, 12; includes linked allergen search.';


-- Automatic allergen resolution is deliberately unchanged.


-- Group summaries and comment detail within a single consistent statement.
-- Definer access is necessary because direct comment-table reads are restricted.
create function public.admin_get_recipe_comment_page_v2(
  p_query text, p_status text, p_recipe_page integer,
  p_recipe_id uuid, p_comment_page integer
) returns jsonb
language plpgsql stable security definer set search_path = ''
as $function$
declare
  v_pattern text;
  v_result jsonb;
begin
  if auth.uid() is null or public.is_admin() is not true then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('all','visible','hidden')
    or p_recipe_page is null or p_recipe_page < 1
    or p_comment_page is null or p_comment_page < 1
    or char_length(coalesce(p_query,'')) > 160 then
    raise exception 'Invalid comment page parameters' using errcode = '22023';
  end if;
  v_pattern := '%' || replace(replace(replace(btrim(coalesce(p_query,'')), '!', '!!'), '%', '!%'), '_', '!_') || '%';

  with stats as (
    select count(*) as total,
      count(*) filter (where not c.is_hidden) as visible,
      count(*) filter (where c.is_hidden) as hidden
    from public.recipe_comments c
  ), grouped as materialized (
    select r.id, r.title::text as title, r.slug::text as slug,
      count(*) as total,
      count(*) filter (where c.is_hidden) as hidden,
      count(*) filter (where p_status = 'all' or (p_status = 'visible' and not c.is_hidden) or (p_status = 'hidden' and c.is_hidden)) as matched,
      max(c.created_at) filter (where p_status = 'all' or (p_status = 'visible' and not c.is_hidden) or (p_status = 'hidden' and c.is_hidden)) as latest
    from public.recipes r
    join public.recipe_comments c on c.recipe_id = r.id
    where r.title ilike v_pattern escape '!'
    group by r.id, r.title, r.slug
    having count(*) filter (where p_status = 'all' or (p_status = 'visible' and not c.is_hidden) or (p_status = 'hidden' and c.is_hidden)) > 0
  ), group_totals as (
    select count(*) as total, greatest(1::bigint, (count(*) + 5) / 6) as pages from grouped
  ), group_bounds as (
    select total, pages, least(p_recipe_page::bigint, pages) as page from group_totals
  ), page_groups as materialized (
    select * from grouped order by latest desc, id
    limit 6 offset (select (page - 1) * 6 from group_bounds)
  ), selected_group as (
    select * from page_groups
    order by (id is not distinct from p_recipe_id) desc, latest desc, id
    limit 1
  ), detail_totals as (
    select coalesce((select matched from selected_group),0) as total
  ), detail_bounds as (
    select total, greatest(1::bigint,(total+4)/5) as pages,
      least(case when exists (select 1 from selected_group where id=p_recipe_id)
        then p_comment_page::bigint else 1::bigint end, greatest(1::bigint,(total+4)/5)) as page
    from detail_totals
  ), detail_rows as materialized (
    select c.id, c.user_id, c.body, c.image_paths, c.is_hidden, c.hidden_at, c.hidden_by,
      c.created_at, c.updated_at, g.id as recipe_id, g.title, g.slug
    from selected_group g join public.recipe_comments c on c.recipe_id=g.id
    where p_status='all' or (p_status='visible' and not c.is_hidden) or (p_status='hidden' and c.is_hidden)
    order by c.created_at desc, c.id desc
    limit 5 offset (select (page - 1) * 5 from detail_bounds)
  )
  select jsonb_build_object(
    'statistics', jsonb_build_object('total',s.total,'visible',s.visible,'hidden',s.hidden),
    'groups', coalesce((select jsonb_agg(to_jsonb(g) order by g.latest desc,g.id) from page_groups g),'[]'::jsonb),
    'groupTotal', b.total, 'groupPage', b.page, 'groupPages', b.pages,
    'selectedId', (select id from selected_group),
    'commentTotal', d.total, 'commentPage', d.page, 'commentPages', d.pages,
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'comment_id', c.id, 'recipe_id', c.recipe_id,
        'recipe_title', c.title, 'recipe_slug', c.slug,
        'author_id', c.user_id,
        'author_display_name', coalesce(nullif(btrim(a.display_name),''),'Usuario'),
        'author_avatar_url', a.avatar_url,
        'body', c.body, 'image_paths', c.image_paths, 'is_hidden', c.is_hidden,
        'hidden_at', c.hidden_at, 'hidden_by', c.hidden_by,
        'hidden_by_display_name', case when c.hidden_by is null then null
          else coalesce(nullif(btrim(m.display_name),''),'Administrador') end,
        'created_at', c.created_at, 'updated_at', c.updated_at
      ) order by c.created_at desc,c.id desc)
      from detail_rows c
      left join public.profiles a on a.id=c.user_id
      left join public.profiles m on m.id=c.hidden_by
    ),'[]'::jsonb)
  ) into v_result
  from stats s cross join group_bounds b cross join detail_bounds d;
  return v_result;
end;
$function$;
revoke all on function public.admin_get_recipe_comment_page_v2(text,text,integer,uuid,integer)
  from public, anon, authenticated, service_role;
grant execute on function public.admin_get_recipe_comment_page_v2(text,text,integer,uuid,integer) to authenticated;
comment on function public.admin_get_recipe_comment_page_v2(text,text,integer,uuid,integer)
  is 'Admin-only bounded recipe groups (6) and selected comments (5); latest matching publication first.';

commit;
