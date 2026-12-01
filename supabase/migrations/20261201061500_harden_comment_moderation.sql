-- =========================================================
-- CociHub
-- Community comment integrity and moderation history
-- =========================================================


-- =========================================================
-- 1. COMMENT STRUCTURAL INTEGRITY
-- =========================================================

alter table public.recipe_comments

  add constraint recipe_comments_nonblank_body_check

  check (
    body ~ '[^[:space:]]'
  ),

  add constraint recipe_comments_hidden_timestamp_check

  check (
    not is_hidden
    or hidden_at is not null
  );


-- =========================================================
-- 2. PRIVATE MODERATION HISTORY
--
-- No comment body or image content is retained.
-- No foreign keys: deleting the original comment does
-- not erase its administrative moderation history.
-- =========================================================

create table cocihub_private.comment_moderation_history (

  id uuid primary key default gen_random_uuid(),

  comment_id uuid not null,

  recipe_id uuid not null,

  actor_id uuid not null,

  event_type text not null,

  occurred_at timestamptz not null
    default clock_timestamp(),

  constraint comment_moderation_event_type_check

    check (
      event_type in (
        'hidden',
        'restored',
        'deleted'
      )
    )

);


create index comment_moderation_history_comment_idx

on cocihub_private.comment_moderation_history (
  comment_id,
  occurred_at
);


alter table
cocihub_private.comment_moderation_history

enable row level security;


revoke all on table
cocihub_private.comment_moderation_history

from public, anon, authenticated, service_role;


-- =========================================================
-- 3. SAFE COMMENT CREATION
-- =========================================================

create or replace function public.add_recipe_comment(

  p_recipe_id uuid,

  p_body text

)

returns uuid

language plpgsql
security definer
set search_path = ''

as $function$

declare

  v_user_id uuid := auth.uid();

  v_body text;

  v_comment_id uuid;

begin

  if v_user_id is null then

    raise exception 'Not authenticated'
      using errcode = '42501';

  end if;


  if not exists (

    select 1
    from public.profiles
    where id = v_user_id

  ) then

    raise exception 'User profile not found'
      using errcode = 'P0002';

  end if;


  v_body := btrim(coalesce(p_body, ''));


  if v_body !~ '[^[:space:]]'

    or char_length(v_body) > 2000

  then

    raise exception 'Invalid comment body'
      using errcode = '22023';

  end if;


  -- FOR SHARE conflicts with recipe status updates,
  -- including the FOR NO KEY UPDATE lock from AUD-138.

  perform 1

  from public.recipes r

  where r.id = p_recipe_id

    and r.status = 'published'

  for share;


  if not found then

    raise exception 'Published recipe not found'
      using errcode = 'P0002';

  end if;


  insert into public.recipe_comments (

    recipe_id,

    user_id,

    body

  )

  values (

    p_recipe_id,

    v_user_id,

    v_body

  )

  returning id into v_comment_id;


  return v_comment_id;

end;

$function$;


-- =========================================================
-- 4. SAFE COMMENT EDITING
-- =========================================================

create or replace function public.update_recipe_comment(

  p_comment_id uuid,

  p_body text

)

returns void

language plpgsql
security definer
set search_path = ''

as $function$

declare

  v_user_id uuid := auth.uid();

  v_body text;

  v_recipe_id uuid;

begin

  if v_user_id is null then

    raise exception 'Not authenticated'
      using errcode = '42501';

  end if;


  v_body := btrim(coalesce(p_body, ''));


  if v_body !~ '[^[:space:]]'

    or char_length(v_body) > 2000

  then

    raise exception 'Invalid comment body'
      using errcode = '22023';

  end if;


  -- Lock the parent recipe before modifying the comment.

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


  -- Recheck comment ownership and visibility after
  -- acquiring the parent lock.

  update public.recipe_comments

  set

    body = v_body,

    updated_at = case

      when body is distinct from v_body
        then now()

      else updated_at

    end

  where id = p_comment_id

    and recipe_id = v_recipe_id

    and user_id = v_user_id

    and is_hidden = false;


  if not found then

    raise exception 'Comment not found or not authorized'
      using errcode = '42501';

  end if;

end;

$function$;


-- =========================================================
-- 5. TRANSACTIONAL MODERATION HISTORY
-- =========================================================

create or replace function
public.admin_set_recipe_comment_hidden(

  p_comment_id uuid,

  p_hidden boolean

)

returns void

language plpgsql
security definer
set search_path = ''

as $function$

declare

  v_admin_id uuid := auth.uid();

  v_comment public.recipe_comments%rowtype;

begin

  if v_admin_id is null

    or public.is_admin() is not true

  then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  if p_hidden is null then

    raise exception 'Invalid moderation state'
      using errcode = '22023';

  end if;


  select *

  into v_comment

  from public.recipe_comments

  where id = p_comment_id

  for update;


  if not found then

    raise exception 'Comment not found'
      using errcode = 'P0002';

  end if;


  -- Repeated moderation requests are idempotent.

  if v_comment.is_hidden = p_hidden then

    return;

  end if;


  update public.recipe_comments

  set

    is_hidden = p_hidden,

    hidden_at = case

      when p_hidden then clock_timestamp()

      else null

    end,

    hidden_by = case

      when p_hidden then v_admin_id

      else null

    end

  where id = p_comment_id;


  insert into
    cocihub_private.comment_moderation_history (

      comment_id,

      recipe_id,

      actor_id,

      event_type

    )

  values (

    p_comment_id,

    v_comment.recipe_id,

    v_admin_id,

    case

      when p_hidden then 'hidden'

      else 'restored'

    end

  );

end;

$function$;


-- =========================================================
-- 6. ATOMIC ADMINISTRATIVE DELETION
-- =========================================================

create or replace function
public.admin_delete_recipe_comment_with_images(

  p_comment_id uuid

)

returns text[]

language plpgsql
security definer
set search_path = ''

as $function$

declare

  v_admin_id uuid := auth.uid();

  v_comment public.recipe_comments%rowtype;

begin

  if v_admin_id is null

    or public.is_admin() is not true

  then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  -- Capture the exact row being deleted, including its
  -- current image paths, in the same SQL operation.

  delete from public.recipe_comments

  where id = p_comment_id

  returning * into v_comment;


  if not found then

    raise exception 'Comment not found'
      using errcode = 'P0002';

  end if;


  insert into
    cocihub_private.comment_moderation_history (

      comment_id,

      recipe_id,

      actor_id,

      event_type

    )

  values (

    p_comment_id,

    v_comment.recipe_id,

    v_admin_id,

    'deleted'

  );


  return v_comment.image_paths;

end;

$function$;


-- =========================================================
-- 7. PREVENT LEGACY ADMIN DELETION FROM LOSING IMAGE PATHS
-- =========================================================

create or replace function
public.admin_delete_recipe_comment(

  p_comment_id uuid

)

returns void

language plpgsql
security definer
set search_path = ''

as $function$

declare

  v_image_paths text[];

begin

  if auth.uid() is null

    or public.is_admin() is not true

  then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  select image_paths

  into v_image_paths

  from public.recipe_comments

  where id = p_comment_id

  for update;


  if not found then

    raise exception 'Comment not found'
      using errcode = 'P0002';

  end if;


  if cardinality(v_image_paths) > 0 then

    raise exception
      'Comment images require the image-aware deletion RPC'
      using errcode = '22023';

  end if;


  perform
    public.admin_delete_recipe_comment_with_images(
      p_comment_id
    );

end;

$function$;


-- =========================================================
-- 8. HARDEN ADMINISTRATIVE READ AUTHORIZATION
-- =========================================================

do $migration$

declare

  v_definition text;

  v_modified text;

begin

  v_definition := pg_get_functiondef(

    'public.get_admin_recipe_comments()'::regprocedure

  );


  if (

    select count(*)

    from regexp_matches(

      v_definition,

      'or not public\.is_admin\(\)',

      'g'

    )

  ) <> 1 then

    raise exception
      'Unexpected admin comment authorization';

  end if;


  v_modified := replace(

    v_definition,

    'or not public.is_admin()',

    'or public.is_admin() is not true'

  );


  execute v_modified;

end;

$migration$;


comment on table
cocihub_private.comment_moderation_history

is 'Private transactional history of administrative comment moderation decisions.';


-- Existing RPC signatures and grants are preserved.
-- Existing Storage policies remain unchanged.
-- No existing comments or ratings are removed.
