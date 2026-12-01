-- =========================================================
-- CociHub
-- Comment image reference integrity and cleanup queue
-- =========================================================


-- =========================================================
-- 1. CANONICAL IMAGE PATH VALIDATION
-- =========================================================

create function
cocihub_private.is_comment_image_path(

  p_path text,
  p_user_id uuid,
  p_comment_id uuid

)

returns boolean

language sql
immutable
strict

set search_path = ''

as $function$

  select p_path ~ (

    '^' ||

    p_user_id::text ||

    '/' ||

    p_comment_id::text ||

    '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'

  );

$function$;


revoke all on function
cocihub_private.is_comment_image_path(text, uuid, uuid)

from public, anon, authenticated, service_role;


-- =========================================================
-- 2. VERIFY EXISTING REFERENCES
--
-- Abort rather than silently modify historical data.
-- =========================================================

do $migration$
begin

  if exists (

    select 1

    from public.recipe_comments c

    cross join lateral
      unnest(c.image_paths) p(path)

    where cocihub_private.is_comment_image_path(
      p.path,
      c.user_id,
      c.id
    ) is not true

  ) then

    raise exception
      'Existing comment image paths require manual review';

  end if;


  if exists (

    select 1

    from public.recipe_comments c

    where coalesce(array_ndims(c.image_paths), 1) <> 1

      or cardinality(c.image_paths) <> (

        select count(distinct p.path)
        from unnest(c.image_paths) p(path)

      )

  ) then

    raise exception
      'Existing comment image arrays require manual review';

  end if;

end;
$migration$;


-- =========================================================
-- 3. PRIVATE DURABLE CLEANUP QUEUE
-- =========================================================

create table cocihub_private.comment_image_cleanup_queue (

  path text primary key,

  comment_id uuid not null,

  author_id uuid not null,

  queued_at timestamptz not null
    default clock_timestamp(),

  constraint comment_cleanup_path_check

    check (

      cocihub_private.is_comment_image_path(
        path,
        author_id,
        comment_id
      ) is true

    )

);


create index comment_image_cleanup_queued_at_idx

on cocihub_private.comment_image_cleanup_queue (
  queued_at,
  path
);


alter table
cocihub_private.comment_image_cleanup_queue

enable row level security;


revoke all on table
cocihub_private.comment_image_cleanup_queue

from public, anon, authenticated, service_role;


-- =========================================================
-- 4. TRANSACTIONAL CLEANUP REGISTRATION
--
-- Queue removed references, including cascade deletions.
-- Do not modify storage.objects directly.
-- =========================================================

create function
cocihub_private.enqueue_removed_comment_images()

returns trigger

language plpgsql
security definer

set search_path = ''

as $function$

declare

  v_remaining text[];

begin

  if tg_op = 'DELETE' then

    v_remaining := array[]::text[];

  else

    v_remaining := new.image_paths;

  end if;


  insert into
    cocihub_private.comment_image_cleanup_queue (

      path,
      comment_id,
      author_id

    )

  select

    p.path,
    old.id,
    old.user_id

  from unnest(old.image_paths) p(path)

  where not (p.path = any(v_remaining))

  on conflict (path) do nothing;


  return null;

end;

$function$;


revoke all on function
cocihub_private.enqueue_removed_comment_images()

from public, anon, authenticated, service_role;


create trigger recipe_comments_enqueue_removed_images

after update of image_paths or delete

on public.recipe_comments

for each row

execute function
cocihub_private.enqueue_removed_comment_images();


-- =========================================================
-- 5. HARDEN STORAGE UPLOAD AUTHORIZATION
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

    and exists (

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

    and not exists (

      select 1

      from cocihub_private.comment_image_cleanup_queue q

      where q.path = p_object_name

    );

$function$;


-- =========================================================
-- 6. SAFE COMMENT IMAGE ASSOCIATION
-- =========================================================

create or replace function
public.set_recipe_comment_images(

  p_comment_id uuid,

  p_image_paths text[]

)

returns void

language plpgsql
security definer

set search_path = ''

as $function$

declare

  v_user_id uuid := auth.uid();

  v_recipe_id uuid;

  v_image_paths text[] :=
    coalesce(p_image_paths, array[]::text[]);

begin

  if v_user_id is null then

    raise exception 'Not authenticated'
      using errcode = '42501';

  end if;


  if coalesce(array_ndims(v_image_paths), 1) <> 1

    or coalesce(array_lower(v_image_paths, 1), 1) <> 1

    or cardinality(v_image_paths) > 3

  then

    raise exception 'Invalid comment image collection'
      using errcode = '22023';

  end if;


  if exists (

    select 1

    from unnest(v_image_paths) p(path)

    where cocihub_private.is_comment_image_path(

      p.path,
      v_user_id,
      p_comment_id

    ) is not true

  ) then

    raise exception 'Invalid comment image path'
      using errcode = '22023';

  end if;


  if cardinality(v_image_paths) <> (

    select count(distinct p.path)
    from unnest(v_image_paths) p(path)

  ) then

    raise exception 'Duplicate comment image path'
      using errcode = '22023';

  end if;


  -- Parent recipe lock comes before the comment lock.

  select r.id

  into v_recipe_id

  from public.recipes r

  join public.recipe_comments c
    on c.recipe_id = r.id

  where c.id = p_comment_id

    and c.user_id = v_user_id

    and c.is_hidden = false

    and r.status = 'published'

  for share of r;


  if not found then

    raise exception 'Comment not found or not authorized'
      using errcode = '42501';

  end if;


  -- Revalidate ownership and visibility after locking.

  perform 1

  from public.recipe_comments c

  where c.id = p_comment_id

    and c.recipe_id = v_recipe_id

    and c.user_id = v_user_id

    and c.is_hidden = false

  for update;


  if not found then

    raise exception 'Comment not found or not authorized'
      using errcode = '42501';

  end if;


  -- Never reattach paths already scheduled for cleanup.

  if exists (

    select 1

    from unnest(v_image_paths) p(path)

    join cocihub_private.comment_image_cleanup_queue q
      on q.path = p.path

  ) then

    raise exception 'Comment image is pending cleanup'
      using errcode = '22023';

  end if;


  -- Validate the actual Storage metadata and ownership.
  -- No direct INSERT, UPDATE or DELETE on storage.objects.

  if exists (

    select 1

    from unnest(v_image_paths) p(path)

    where not exists (

      select 1

      from storage.objects o

      where o.bucket_id = 'recipe-comment-images'

        and o.name = p.path

        and o.owner_id = v_user_id::text

    )

  ) then

    raise exception 'Comment image unavailable'
      using errcode = '22023';

  end if;


  -- Preserve the existing updated_at semantics.
  -- Initial photo attachment does not mark a comment edited.

  update public.recipe_comments

  set image_paths = v_image_paths

  where id = p_comment_id

    and image_paths is distinct from v_image_paths;

end;

$function$;


comment on table
cocihub_private.comment_image_cleanup_queue

is 'Durable queue of removed comment image references. Storage deletion requires a separate controlled processor.';


-- Existing RPC signatures and permissions are preserved.
-- Existing Storage policies remain unchanged.
-- No physical Storage objects are deleted.
-- No automatic cleanup processor is activated.
