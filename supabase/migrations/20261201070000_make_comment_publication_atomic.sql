-- =========================================================
-- CociHub
-- Atomic publication of comments with photographs
-- =========================================================


-- =========================================================
-- 1. PRIVATE PUBLICATION RESERVATIONS
-- =========================================================

create table cocihub_private.comment_publication_reservations (

  id uuid primary key default gen_random_uuid(),

  recipe_id uuid not null
    references public.recipes(id)
    on delete cascade,

  user_id uuid not null
    references public.profiles(id)
    on delete cascade,

  body text not null,

  image_paths text[] not null,

  created_at timestamptz not null,

  expires_at timestamptz not null,

  constraint comment_reservation_body_check
    check (
      body ~ '[^[:space:]]'
      and char_length(body) <= 2000
    ),

  constraint comment_reservation_image_count_check
    check (
      cardinality(image_paths) between 1 and 3
    ),

  constraint comment_reservation_expiry_check
    check (expires_at > created_at)

);


create index comment_reservation_user_expiry_idx

on cocihub_private.comment_publication_reservations (
  user_id,
  expires_at
);


create index comment_reservation_recipe_idx

on cocihub_private.comment_publication_reservations (
  recipe_id
);


alter table
cocihub_private.comment_publication_reservations

enable row level security;


revoke all on table
cocihub_private.comment_publication_reservations

from public, anon, authenticated, service_role;


-- =========================================================
-- 2. PREPARE COMMENT PUBLICATION
-- =========================================================

create function
public.reserve_recipe_comment_publication(

  p_recipe_id uuid,

  p_body text,

  p_extensions text[]

)

returns jsonb

language plpgsql
security definer
set search_path = ''

as $function$

declare

  v_user_id uuid := auth.uid();

  v_comment_id uuid := gen_random_uuid();

  v_body text := btrim(coalesce(p_body, ''));

  v_now timestamptz;

  v_extension text;

  v_paths text[] := array[]::text[];

begin

  if v_user_id is null then

    raise exception 'Not authenticated'
      using errcode = '42501';

  end if;


  if v_body !~ '[^[:space:]]'

    or char_length(v_body) > 2000

  then

    raise exception 'Invalid comment body'
      using errcode = '22023';

  end if;


  if p_extensions is null

    or coalesce(array_ndims(p_extensions), 1) <> 1

    or cardinality(p_extensions) not between 1 and 3

  then

    raise exception 'Invalid image collection'
      using errcode = '22023';

  end if;


  foreach v_extension in array p_extensions
  loop

    if v_extension is null

      or v_extension not in ('jpg', 'png', 'webp')

    then

      raise exception 'Invalid image extension'
        using errcode = '22023';

    end if;


    v_paths := array_append(

      v_paths,

      v_user_id::text || '/' ||

      v_comment_id::text || '/' ||

      gen_random_uuid()::text || '.' ||

      v_extension

    );

  end loop;


  -- Verify recipe publication and preserve lock order.

  perform 1

  from public.recipes

  where id = p_recipe_id
    and status = 'published'

  for share;


  if not found then

    raise exception 'Published recipe not found'
      using errcode = 'P0002';

  end if;


  -- Serialize reservation creation for the same user.

  perform 1

  from public.profiles

  where id = v_user_id

  for no key update;


  if not found then

    raise exception 'User profile not found'
      using errcode = 'P0002';

  end if;


  v_now := clock_timestamp();


  if (

    select count(*)

    from cocihub_private.comment_publication_reservations

    where user_id = v_user_id
      and expires_at > v_now

  ) >= 5 then

    raise exception 'Too many active comment reservations'
      using errcode = 'PT429';

  end if;


  insert into
    cocihub_private.comment_publication_reservations (

      id,
      recipe_id,
      user_id,
      body,
      image_paths,
      created_at,
      expires_at

    )

  values (

    v_comment_id,
    p_recipe_id,
    v_user_id,
    v_body,
    v_paths,
    v_now,
    v_now + interval '20 minutes'

  );


  return jsonb_build_object(

    'commentId', v_comment_id,

    'paths', to_jsonb(v_paths)

  );

end;

$function$;


-- =========================================================
-- 3. EXTEND STORAGE UPLOAD AUTHORIZATION
--
-- Existing comment editing remains supported.
-- Unpublished reservations authorize only exact paths.
-- =========================================================

create or replace function
public.can_upload_recipe_comment_image(

  p_object_name text

)

returns boolean

language sql
stable
security definer

set search_path = ''

as $function$

  select auth.uid() is not null

    and (

      exists (

        select 1

        from public.recipe_comments c

        join public.recipes r
          on r.id = c.recipe_id

        where c.user_id = auth.uid()

          and c.id::text =
            split_part(p_object_name, '/', 2)

          and c.is_hidden = false

          and r.status = 'published'

          and cocihub_private.is_comment_image_path(
            p_object_name,
            c.user_id,
            c.id
          ) is true

      )

      or exists (

        select 1

        from
          cocihub_private.comment_publication_reservations s

        join public.recipes r
          on r.id = s.recipe_id

        where s.user_id = auth.uid()

          and s.expires_at > statement_timestamp()

          and r.status = 'published'

          and p_object_name = any(s.image_paths)

      )

    )

    and not exists (

      select 1

      from cocihub_private.comment_image_cleanup_queue q

      where q.path = p_object_name

    );

$function$;


-- =========================================================
-- 4. FINALIZE PUBLICATION ATOMICALLY
-- =========================================================

create function
public.finalize_recipe_comment_publication(

  p_comment_id uuid

)

returns uuid

language plpgsql
security definer

set search_path = ''

as $function$

declare

  v_user_id uuid := auth.uid();

  v_recipe_id uuid;

  v_reservation
    cocihub_private.comment_publication_reservations%rowtype;

begin

  if v_user_id is null then

    raise exception 'Not authenticated'
      using errcode = '42501';

  end if;


  -- A retry after successful publication returns
  -- the original comment identifier.

  if exists (

    select 1

    from public.recipe_comments

    where id = p_comment_id
      and user_id = v_user_id

  ) then

    return p_comment_id;

  end if;


  select recipe_id

  into v_recipe_id

  from
    cocihub_private.comment_publication_reservations

  where id = p_comment_id
    and user_id = v_user_id;


  if not found then

    raise exception 'Publication reservation unavailable'
      using errcode = '42501';

  end if;


  perform 1

  from public.recipes

  where id = v_recipe_id
    and status = 'published'

  for share;


  if not found then

    raise exception 'Published recipe not found'
      using errcode = 'P0002';

  end if;


  select *

  into v_reservation

  from
    cocihub_private.comment_publication_reservations

  where id = p_comment_id

    and user_id = v_user_id

    and recipe_id = v_recipe_id

  for update;


  if not found then

    -- Handle a concurrent successful finalization.

    if exists (

      select 1

      from public.recipe_comments

      where id = p_comment_id
        and user_id = v_user_id

    ) then

      return p_comment_id;

    end if;

    raise exception 'Publication reservation unavailable'
      using errcode = '42501';

  end if;


  if v_reservation.expires_at <= clock_timestamp() then

    raise exception 'Publication reservation expired'
      using errcode = '22023';

  end if;


  -- Validate every reserved image before publishing.

  if exists (

    select 1

    from unnest(v_reservation.image_paths) p(path)

    where cocihub_private.is_comment_image_path(

      p.path,
      v_user_id,
      p_comment_id

    ) is not true

    or exists (

      select 1

      from cocihub_private.comment_image_cleanup_queue q

      where q.path = p.path

    )

    or not exists (

      select 1

      from storage.objects o

      where o.bucket_id = 'recipe-comment-images'

        and o.name = p.path

        and o.owner_id = v_user_id::text

    )

  ) then

    raise exception 'Reserved comment images unavailable'
      using errcode = '22023';

  end if;


  insert into public.recipe_comments (

    id,

    recipe_id,

    user_id,

    body,

    image_paths

  )

  values (

    v_reservation.id,

    v_reservation.recipe_id,

    v_reservation.user_id,

    v_reservation.body,

    v_reservation.image_paths

  );


  delete from
    cocihub_private.comment_publication_reservations

  where id = p_comment_id;


  return p_comment_id;

end;

$function$;


-- =========================================================
-- 5. RPC PERMISSIONS
-- =========================================================

revoke all on function
public.reserve_recipe_comment_publication(uuid,text,text[])

from public, anon, authenticated, service_role;


revoke all on function
public.finalize_recipe_comment_publication(uuid)

from public, anon, authenticated, service_role;


grant execute on function
public.reserve_recipe_comment_publication(uuid,text,text[])

to authenticated;


grant execute on function
public.finalize_recipe_comment_publication(uuid)

to authenticated;


-- Existing text-only publication remains unchanged.
-- No comment exists before successful finalization.
-- Expired reservations require orphan reconciliation.
-- No physical Storage objects are deleted.
