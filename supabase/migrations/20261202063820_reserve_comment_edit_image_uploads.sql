-- CociHub - Phase C.2: reserved authenticated edit uploads.
-- No physical Storage deletion. No cleanup worker authorization.

-- Keep admission and association consistent during the cutover.
do $migration$
begin
  perform set_config('lock_timeout','5s',true);
  lock table public.recipe_comments,
    cocihub_private.comment_publication_reservations,
    cocihub_private.comment_image_cleanup_queue
  in share row exclusive mode;
  if to_regclass('cocihub_private.comment_image_path_guards') is null then
    raise exception 'Phase C.1 path guards unavailable';
  end if;
  if (select count(*) from pg_trigger where not tgisinternal and tgenabled in ('O','A')
    and ((tgrelid='public.recipe_comments'::regclass and tgname='recipe_comments_guard_image_references')
      or (tgrelid='cocihub_private.comment_publication_reservations'::regclass and tgname='comment_publication_guard_image_references')
      or (tgrelid='cocihub_private.comment_image_cleanup_queue'::regclass and tgname='comment_cleanup_guard_admission'))) <> 3 then
    raise exception 'Phase C.1 triggers unavailable';
  end if;
end;
$migration$;

create table cocihub_private.comment_edit_image_reservations (
  path text primary key,
  comment_id uuid not null,
  author_id uuid not null,
  created_at timestamptz not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  constraint comment_edit_path_check check (
    cocihub_private.is_comment_image_path(path, author_id, comment_id) is true
  ),
  constraint comment_edit_expiry_check check (expires_at > created_at),
  constraint comment_edit_consumed_check check (
    consumed_at is null or (consumed_at >= created_at and consumed_at < expires_at)
  )
);

-- Retain evidence even when a comment is deleted. No cascading FK.
create index comment_edit_active_idx
on cocihub_private.comment_edit_image_reservations
  (comment_id, expires_at) where consumed_at is null;

create table cocihub_private.comment_image_upload_cutover (
  singleton boolean primary key default true check (singleton),
  cutover_at timestamptz not null,
  legacy_signed_not_before timestamptz not null,
  check (legacy_signed_not_before >= cutover_at + interval '2 hours')
);
insert into cocihub_private.comment_image_upload_cutover
  (cutover_at, legacy_signed_not_before)
select t, t + interval '2 hours' from (select clock_timestamp() t) s;

alter table cocihub_private.comment_edit_image_reservations owner to postgres;
alter table cocihub_private.comment_image_upload_cutover owner to postgres;
alter table cocihub_private.comment_edit_image_reservations enable row level security;
alter table cocihub_private.comment_image_upload_cutover enable row level security;
revoke all on table cocihub_private.comment_edit_image_reservations,
  cocihub_private.comment_image_upload_cutover
from public, anon, authenticated, service_role, cocihub_image_reader;

-- Reserve exactly one new path, using the existing recipe -> comment lock order.
create function public.reserve_recipe_comment_edit_image(
  p_comment_id uuid, p_extension text
) returns text
language plpgsql security definer set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_recipe_id uuid;
  v_comment public.recipe_comments%rowtype;
  v_path text;
  v_now timestamptz;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if p_extension is null or p_extension not in ('jpg','png','webp') then
    raise exception 'Invalid image extension' using errcode = '22023';
  end if;
  select r.id into v_recipe_id
  from public.recipes r join public.recipe_comments c on c.recipe_id = r.id
  where c.id = p_comment_id and c.user_id = v_user_id
    and not c.is_hidden and r.status = 'published'
  for share of r;
  if not found then
    raise exception 'Comment not found or not authorized' using errcode = '42501';
  end if;
  select c.* into v_comment from public.recipe_comments c
  where c.id = p_comment_id and c.user_id = v_user_id
    and c.recipe_id = v_recipe_id and not c.is_hidden
  for update;
  if not found then
    raise exception 'Comment not found or not authorized' using errcode = '42501';
  end if;
  if cardinality(v_comment.image_paths) >= 3 then
    raise exception 'Comment image limit reached' using errcode = '22023';
  end if;
  v_now := clock_timestamp();
  -- Allow abandoned attempts to expire without immediately blocking a retry.
  if (select count(*) from cocihub_private.comment_edit_image_reservations e
      where e.comment_id = p_comment_id and e.consumed_at is null
        and e.expires_at > v_now) >= 9 then
    raise exception 'Too many active edit image reservations' using errcode = 'PT429';
  end if;
  v_path := v_user_id::text || '/' || p_comment_id::text || '/' ||
    gen_random_uuid()::text || '.' || p_extension;
  -- A fresh path must not already have a persistent coordination key.
  insert into cocihub_private.comment_image_path_guards(path) values (v_path);
  if exists (select 1 from storage.objects o
      where o.bucket_id = 'recipe-comment-images' and o.name = v_path) then
    raise exception 'Comment image path collision' using errcode = '22023';
  end if;
  insert into cocihub_private.comment_edit_image_reservations
    (path, comment_id, author_id, created_at, expires_at)
  values (v_path, p_comment_id, v_user_id, v_now, v_now + interval '20 minutes');
  return v_path;
end;
$function$;
alter function public.reserve_recipe_comment_edit_image(uuid,text) owner to postgres;
revoke all on function public.reserve_recipe_comment_edit_image(uuid,text)
from public, anon, authenticated, service_role, cocihub_image_reader;
grant execute on function public.reserve_recipe_comment_edit_image(uuid,text) to authenticated;

-- Only an exact, active reservation permits an authenticated upload.
-- Keep the existing atomic publication branch unchanged in meaning.
create or replace function public.can_upload_recipe_comment_image(p_object_name text)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select auth.uid() is not null and (
    exists (
      select 1 from cocihub_private.comment_edit_image_reservations e
      join public.recipe_comments c on c.id = e.comment_id and c.user_id = e.author_id
      join public.recipes r on r.id = c.recipe_id
      where e.path = p_object_name and e.author_id = auth.uid()
        and e.consumed_at is null and e.expires_at > statement_timestamp()
        and not c.is_hidden and r.status = 'published'
    ) or exists (
      select 1 from cocihub_private.comment_publication_reservations s
      join public.recipes r on r.id = s.recipe_id
      where s.user_id = auth.uid() and s.expires_at > statement_timestamp()
        and r.status = 'published' and p_object_name = any(s.image_paths)
    )
  ) and not exists (
    select 1 from cocihub_private.comment_image_cleanup_queue q where q.path = p_object_name
  );
$function$;

-- Existing C.1 trigger locks all old/new paths first (alphabetical trigger order).
-- Consume only newly attached edit paths, in the same transaction as the update.
create function cocihub_private.consume_comment_edit_image_reservations()
returns trigger language plpgsql security definer set search_path = ''
as $function$
declare
  v_path text;
  v_now timestamptz;
begin
  for v_path in
    select distinct p.path collate "C" from unnest(new.image_paths) p(path)
    where not (p.path = any(old.image_paths)) order by 1
  loop
    v_now := clock_timestamp();
    update cocihub_private.comment_edit_image_reservations e
    set consumed_at = v_now
    where e.path = v_path and e.comment_id = new.id and e.author_id = new.user_id
      and e.consumed_at is null and e.expires_at > v_now;
    if not found then
      raise exception 'Comment edit image reservation unavailable' using errcode = 'PZC05';
    end if;
  end loop;
  return new;
end;
$function$;
alter function cocihub_private.consume_comment_edit_image_reservations() owner to postgres;
revoke all on function cocihub_private.consume_comment_edit_image_reservations()
from public, anon, authenticated, service_role, cocihub_image_reader;
create trigger recipe_comments_guard_reserved_edit
before update of image_paths on public.recipe_comments
for each row execute function cocihub_private.consume_comment_edit_image_reservations();

-- Extend C.1 admission guard; keep attached and publication checks.
create or replace function cocihub_private.guard_comment_image_cleanup()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if cocihub_private.is_comment_image_path(new.path,new.author_id,new.comment_id) is not true then
    raise exception 'Invalid cleanup image path' using errcode = '22023';
  end if;
  perform cocihub_private.lock_comment_image_paths(array[new.path]);
  if exists (select 1 from public.recipe_comments c where new.path = any(c.image_paths)) then
    raise exception 'Comment image is still attached' using errcode = 'PZC02';
  end if;
  if exists (select 1 from cocihub_private.comment_publication_reservations r
    where new.path = any(r.image_paths) and r.expires_at > clock_timestamp()) then
    raise exception 'Comment image has an active reservation' using errcode = 'PZC03';
  end if;
  if exists (select 1 from cocihub_private.comment_edit_image_reservations e
    where e.path = new.path and e.consumed_at is null and e.expires_at > clock_timestamp()) then
    raise exception 'Comment image has an active edit reservation' using errcode = 'PZC04';
  end if;
  return new;
end;
$function$;

-- Restrict ordinary Storage operations; leave deletion compatibility until G/H.
-- This does not claim to revoke signed tokens already issued before the cutover.
alter policy comment_images_allowed_operations on storage.objects
using (bucket_id <> 'recipe-comment-images' or storage.allow_any_operation(
  array['object.upload','object.delete','object.delete_many']::text[]))
with check (bucket_id <> 'recipe-comment-images' or storage.allow_any_operation(
  array['object.upload','object.delete','object.delete_many']::text[]));

comment on table cocihub_private.comment_image_upload_cutover is
  'Minimum legacy signed URL quarantine only; not permission to activate cleanup. Verify cutover, in-flight uploads and late object reconciliation independently.';
comment on table cocihub_private.comment_edit_image_reservations is
  'Persistent edit upload authorizations. Consumed or expired records are retained; cleanup must coordinate through path guards.';
