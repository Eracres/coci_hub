-- CociHub - Phase I.6.1
-- Atomic individual comment image removal.
-- No direct Storage deletion or worker activation.

create function cocihub_private.comment_edit_retained_paths(
  p_current_paths text[],
  p_expected_paths text[],
  p_removed_paths text[]
)
returns text[]
language plpgsql
immutable
set search_path = ''
as $function$
begin
  if p_expected_paths is null
    or p_removed_paths is null
    or coalesce(array_ndims(p_expected_paths), 1) <> 1
    or coalesce(array_lower(p_expected_paths, 1), 1) <> 1
    or coalesce(array_ndims(p_removed_paths), 1) <> 1
    or coalesce(array_lower(p_removed_paths, 1), 1) <> 1
    or cardinality(p_expected_paths) > 3
    or cardinality(p_removed_paths) > 3
  then
    raise exception 'Invalid image selection'
      using errcode = '22023';
  end if;

  if p_current_paths is distinct from p_expected_paths then
    raise exception 'Comment image selection changed'
      using errcode = 'PT409';
  end if;

  if cardinality(p_removed_paths) <> (
    select count(distinct p.path)
    from unnest(p_removed_paths) p(path)
  )
  or exists (
    select 1
    from unnest(p_removed_paths) p(path)
    where not coalesce(p.path = any(p_current_paths), false)
  )
  then
    raise exception 'Invalid removed image paths'
      using errcode = '22023';
  end if;

  return array(
    select p.path
    from unnest(p_current_paths)
      with ordinality as p(path, position)
    where not (p.path = any(p_removed_paths))
    order by p.position
  );
end;
$function$;

alter function cocihub_private.comment_edit_retained_paths(
  text[], text[], text[]
) owner to postgres;

revoke all on function
  cocihub_private.comment_edit_retained_paths(
    text[], text[], text[]
  )
from public, anon, authenticated, service_role,
     cocihub_image_reader, cocihub_cleanup_worker;


-- Atomic update preserving existing validation and triggers.

create function public.edit_recipe_comment_images(
  p_comment_id uuid,
  p_body text,
  p_expected_body text,
  p_expected_paths text[],
  p_removed_paths text[],
  p_added_paths text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_recipe_id uuid;
  v_comment public.recipe_comments%rowtype;
  v_retained text[];
begin
  if v_user_id is null then
    raise exception 'Not authenticated'
      using errcode = '42501';
  end if;

  if p_added_paths is null
    or coalesce(array_ndims(p_added_paths), 1) <> 1
    or coalesce(array_lower(p_added_paths, 1), 1) <> 1
    or cardinality(p_added_paths) > 3
  then
    raise exception 'Invalid added image paths'
      using errcode = '22023';
  end if;

  select r.id into v_recipe_id
  from public.recipes r
  join public.recipe_comments c
    on c.recipe_id = r.id
  where c.id = p_comment_id
    and c.user_id = v_user_id
    and not c.is_hidden
    and r.status = 'published'
  for share of r;

  if not found then
    raise exception 'Comment not found or not authorized'
      using errcode = '42501';
  end if;

  select c.* into v_comment
  from public.recipe_comments c
  where c.id = p_comment_id
    and c.recipe_id = v_recipe_id
    and c.user_id = v_user_id
    and not c.is_hidden
  for update;

  if not found then
    raise exception 'Comment not found or not authorized'
      using errcode = '42501';
  end if;

  if v_comment.body is distinct from p_expected_body then
    raise exception 'Comment body changed'
      using errcode = 'PT409';
  end if;

  v_retained :=
    cocihub_private.comment_edit_retained_paths(
      v_comment.image_paths,
      p_expected_paths,
      p_removed_paths
    );

  if cardinality(v_retained) +
       cardinality(p_added_paths) > 3
    or p_added_paths && v_comment.image_paths
    or cardinality(p_added_paths) <> (
      select count(distinct p.path)
      from unnest(p_added_paths) p(path)
    )
  then
    raise exception 'Invalid final image collection'
      using errcode = '22023';
  end if;

  perform public.update_recipe_comment(
    p_comment_id,
    p_body
  );

  if cardinality(p_removed_paths) = 0
    and cardinality(p_added_paths) = 0
  then
    return;
  end if;

  perform public.set_recipe_comment_images(
    p_comment_id,
    v_retained || p_added_paths
  );
end;
$function$;

alter function public.edit_recipe_comment_images(
  uuid, text, text, text[], text[], text[]
) owner to postgres;

revoke all on function public.edit_recipe_comment_images(
  uuid, text, text, text[], text[], text[]
)
from public, anon, authenticated, service_role,
     cocihub_image_reader, cocihub_cleanup_worker;

grant execute on function public.edit_recipe_comment_images(
  uuid, text, text, text[], text[], text[]
)
to authenticated;


-- Reserve replacements without prematurely removing images.

create function public.reserve_recipe_comment_replacement_image(
  p_comment_id uuid,
  p_extension text,
  p_expected_paths text[],
  p_removed_paths text[]
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_recipe_id uuid;
  v_comment public.recipe_comments%rowtype;
  v_retained text[];
  v_path text;
  v_now timestamptz;
begin
  if v_user_id is null then
    raise exception 'Not authenticated'
      using errcode = '42501';
  end if;

  if p_extension is null
    or p_extension not in ('jpg', 'png', 'webp')
  then
    raise exception 'Invalid image extension'
      using errcode = '22023';
  end if;

  select r.id into v_recipe_id
  from public.recipes r
  join public.recipe_comments c
    on c.recipe_id = r.id
  where c.id = p_comment_id
    and c.user_id = v_user_id
    and not c.is_hidden
    and r.status = 'published'
  for share of r;

  if not found then
    raise exception 'Comment not found or not authorized'
      using errcode = '42501';
  end if;

  select c.* into v_comment
  from public.recipe_comments c
  where c.id = p_comment_id
    and c.user_id = v_user_id
    and c.recipe_id = v_recipe_id
    and not c.is_hidden
  for update;

  if not found then
    raise exception 'Comment not found or not authorized'
      using errcode = '42501';
  end if;

  v_retained :=
    cocihub_private.comment_edit_retained_paths(
      v_comment.image_paths,
      p_expected_paths,
      p_removed_paths
    );

  if cardinality(v_retained) >= 3 then
    raise exception 'Comment image limit reached'
      using errcode = '22023';
  end if;

  v_now := clock_timestamp();

  if (
    select count(*)
    from cocihub_private.comment_edit_image_reservations e
    where e.comment_id = p_comment_id
      and e.consumed_at is null
      and e.expires_at > v_now
  ) >= 9
  then
    raise exception 'Too many active edit image reservations'
      using errcode = 'PT429';
  end if;

  v_path :=
    v_user_id::text || '/' ||
    p_comment_id::text || '/' ||
    gen_random_uuid()::text || '.' ||
    p_extension;

  insert into
    cocihub_private.comment_image_path_guards(path)
  values (v_path);

  if exists (
    select 1
    from storage.objects o
    where o.bucket_id = 'recipe-comment-images'
      and o.name = v_path
  )
  then
    raise exception 'Comment image path collision'
      using errcode = '22023';
  end if;

  insert into
    cocihub_private.comment_edit_image_reservations (
      path,
      comment_id,
      author_id,
      created_at,
      expires_at
    )
  values (
    v_path,
    p_comment_id,
    v_user_id,
    v_now,
    v_now + interval '20 minutes'
  );

  return v_path;
end;
$function$;

alter function public.reserve_recipe_comment_replacement_image(
  uuid, text, text[], text[]
) owner to postgres;

revoke all on function
  public.reserve_recipe_comment_replacement_image(
    uuid, text, text[], text[]
  )
from public, anon, authenticated, service_role,
     cocihub_image_reader, cocihub_cleanup_worker;

grant execute on function
  public.reserve_recipe_comment_replacement_image(
    uuid, text, text[], text[]
  )
to authenticated;

notify pgrst, 'reload schema';
