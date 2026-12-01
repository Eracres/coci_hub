-- =========================================================
-- CociHub
-- Atomic comment body and image attachment editing
-- =========================================================

create function
public.update_recipe_comment_with_images(

  p_comment_id uuid,

  p_body text,

  p_added_image_paths text[]

)

returns void

language plpgsql
security definer

set search_path = ''

as $function$

declare

  v_added_paths text[] :=
    coalesce(
      p_added_image_paths,
      array[]::text[]
    );

  v_current_paths text[];

begin

  if auth.uid() is null then

    raise exception 'Not authenticated'
      using errcode = '42501';

  end if;


  if coalesce(array_ndims(v_added_paths), 1) <> 1

    or coalesce(array_lower(v_added_paths, 1), 1) <> 1

    or cardinality(v_added_paths) > 3

  then

    raise exception 'Invalid comment image collection'
      using errcode = '22023';

  end if;


  -- Existing RPC validates the body, locks the recipe
  -- and updates the owned visible comment.
  -- Its row lock remains held until transaction end.

  perform public.update_recipe_comment(

    p_comment_id,

    p_body

  );


  -- Text-only edits do not require revalidating existing
  -- historical Storage references.

  if cardinality(v_added_paths) = 0 then

    return;

  end if;


  -- Read the actual current references from PostgreSQL,
  -- not a potentially stale browser snapshot.

  select c.image_paths

  into v_current_paths

  from public.recipe_comments c

  where c.id = p_comment_id

    and c.user_id = auth.uid()

    and c.is_hidden = false

  for update;


  if not found then

    raise exception 'Comment not found or not authorized'
      using errcode = '42501';

  end if;


  -- Existing RPC validates ownership, canonical paths,
  -- duplicates, maximum count, cleanup queue and Storage.
  -- An exception rolls back the body update as well.

  perform public.set_recipe_comment_images(

    p_comment_id,

    v_current_paths || v_added_paths

  );

end;

$function$;


revoke all on function
public.update_recipe_comment_with_images(uuid,text,text[])

from public, anon, authenticated, service_role;


grant execute on function
public.update_recipe_comment_with_images(uuid,text,text[])

to authenticated;


comment on function
public.update_recipe_comment_with_images(uuid,text,text[])

is 'Atomically updates comment text and appends validated image references while preserving existing attachments.';


-- Existing creation and legacy editing RPCs remain available.
-- No physical Storage objects are modified.
