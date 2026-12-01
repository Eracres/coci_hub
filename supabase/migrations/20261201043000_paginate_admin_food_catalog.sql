-- =========================================================
-- CociHub
-- AUD-097/098
-- Paginated administrative food catalog
-- =========================================================

create extension if not exists pg_trgm
with schema extensions;


-- =========================================================
-- SEARCH INDEXES
-- =========================================================

create index food_items_admin_name_trgm_idx

on public.food_items

using gin (
  normalized_name extensions.gin_trgm_ops
);


create index food_items_admin_slug_trgm_idx

on public.food_items

using gin (
  slug extensions.gin_trgm_ops
);


create index food_aliases_admin_search_trgm_idx

on public.food_aliases

using gin (
  normalized_alias extensions.gin_trgm_ops
);


create index food_keywords_admin_search_trgm_idx

on public.food_keywords

using gin (
  normalized_keyword extensions.gin_trgm_ops
);


create index food_items_admin_order_idx

on public.food_items (
  name,
  id
);


-- =========================================================
-- ADMINISTRATIVE CATALOG RPC
-- =========================================================

create function public.admin_get_food_catalog_page(

  p_query text,

  p_status text,

  p_page integer,

  p_selected_id uuid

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
        (count(*) + 24) / 25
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

    limit 25

    offset (
      select (page_number - 1) * 25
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

    'pageSize', 25,

    'pageCount', b.page_count

  )

  into v_result

  from bounds b

  cross join statistics s;


  return v_result;

end;

$function$;


revoke all on function
public.admin_get_food_catalog_page(
  text, text, integer, uuid
)

from public, anon, authenticated, service_role;


grant execute on function
public.admin_get_food_catalog_page(
  text, text, integer, uuid
)

to authenticated;


comment on function
public.admin_get_food_catalog_page(
  text, text, integer, uuid
)

is 'Admin-only paginated food catalog search, global statistics and independent editor selection. AUD-097/098.';


-- Automatic allergen resolution is deliberately unchanged.
