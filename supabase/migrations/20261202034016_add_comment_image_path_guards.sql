-- CociHub - Cleanup Phase C.1
-- Transactional image path coordination.

-- 1. Protect migration consistency.

do $migration$
begin
  perform set_config('lock_timeout', '5s', true);

  lock table
    public.recipe_comments,
    cocihub_private.comment_publication_reservations,
    cocihub_private.comment_image_cleanup_queue
  in share row exclusive mode;

  if exists (
    select 1
    from public.recipe_comments c
    cross join lateral unnest(c.image_paths) p(path)
    where cocihub_private.is_comment_image_path(
      p.path, c.user_id, c.id
    ) is not true
  ) then
    raise exception 'Invalid existing comment image path';
  end if;

  if exists (
    select 1
    from public.recipe_comments c
    join cocihub_private.comment_image_cleanup_queue q
      on q.path = any(c.image_paths)
  ) then
    raise exception 'Attached cleanup path detected';
  end if;

  if exists (
    select 1
    from cocihub_private.comment_publication_reservations r
    join cocihub_private.comment_image_cleanup_queue q
      on q.path = any(r.image_paths)
    where r.expires_at > clock_timestamp()
  ) then
    raise exception 'Reserved cleanup path detected';
  end if;
end;
$migration$;


-- 2. Private persistent coordination registry.

create table cocihub_private.comment_image_path_guards (
  path text primary key
);

alter table cocihub_private.comment_image_path_guards
  owner to postgres;

alter table cocihub_private.comment_image_path_guards
  enable row level security;

revoke all on table
  cocihub_private.comment_image_path_guards
from public, anon, authenticated,
     service_role, cocihub_image_reader;


-- Preserve all existing known paths.

insert into cocihub_private.comment_image_path_guards (path)
select p.path
from public.recipe_comments c
cross join lateral unnest(c.image_paths) p(path)

union

select path
from cocihub_private.comment_image_cleanup_queue

union

select p.path
from cocihub_private.comment_publication_reservations r
cross join lateral unnest(r.image_paths) p(path);


-- 3. Acquire transactional path locks.
-- Stable ordering reduces multi-path deadlocks.
-- A real row update provides conflict detection at
-- stronger PostgreSQL transaction isolation levels.

create function cocihub_private.lock_comment_image_paths(
  p_paths text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_path text;
begin
  for v_path in
    select distinct p.path collate "C"
    from unnest(p_paths) p(path)
    where p.path is not null
    order by 1
  loop
    insert into cocihub_private.comment_image_path_guards (
      path
    )
    values (v_path)
    on conflict (path)
    do update set path = excluded.path;
  end loop;
end;
$function$;


-- 4. Protect comment references and publication reservations.
-- Both tables use id, user_id and image_paths.

create function cocihub_private.guard_comment_image_references()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_paths text[] := array[]::text[];
begin
  if tg_op <> 'INSERT' then
    v_paths := v_paths || old.image_paths;
  end if;

  if tg_op <> 'DELETE' then

    if exists (
      select 1
      from unnest(new.image_paths) p(path)
      where cocihub_private.is_comment_image_path(
        p.path, new.user_id, new.id
      ) is not true
    ) then
      raise exception using
        errcode = '22023',
        message = 'Invalid comment image path';
    end if;

    v_paths := v_paths || new.image_paths;

  end if;

  perform cocihub_private.lock_comment_image_paths(v_paths);

  if tg_op = 'DELETE' then
    return old;
  end if;

  -- Every queue status represents a retired path.
  -- Completed and failed paths remain protected.

  if exists (
    select 1
    from cocihub_private.comment_image_cleanup_queue q
    where q.path = any(new.image_paths)
  ) then
    raise exception using
      errcode = 'PZC01',
      message = 'Comment image path is retired';
  end if;

  return new;
end;
$function$;


create trigger recipe_comments_guard_image_references
before insert or delete or update of image_paths, id, user_id
on public.recipe_comments
for each row
execute function
  cocihub_private.guard_comment_image_references();


create trigger comment_publication_guard_image_references
before insert or update or delete
on cocihub_private.comment_publication_reservations
for each row
execute function
  cocihub_private.guard_comment_image_references();


-- 5. Protect admission to the cleanup queue.

create function cocihub_private.guard_comment_image_cleanup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if cocihub_private.is_comment_image_path(
    new.path, new.author_id, new.comment_id
  ) is not true then
    raise exception using
      errcode = '22023',
      message = 'Invalid cleanup image path';
  end if;

  perform cocihub_private.lock_comment_image_paths(
    array[new.path]
  );

  -- Hidden comments are protected too.

  if exists (
    select 1
    from public.recipe_comments c
    where new.path = any(c.image_paths)
  ) then
    raise exception using
      errcode = 'PZC02',
      message = 'Comment image is still attached';
  end if;

  if exists (
    select 1
    from cocihub_private.comment_publication_reservations r
    where new.path = any(r.image_paths)
      and r.expires_at > clock_timestamp()
  ) then
    raise exception using
      errcode = 'PZC03',
      message = 'Comment image has an active reservation';
  end if;

  return new;
end;
$function$;


create trigger comment_cleanup_guard_admission
before insert
on cocihub_private.comment_image_cleanup_queue
for each row
execute function
  cocihub_private.guard_comment_image_cleanup();


-- 6. Restrict internal functions.

alter function
  cocihub_private.lock_comment_image_paths(text[])
owner to postgres;

alter function
  cocihub_private.guard_comment_image_references()
owner to postgres;

alter function
  cocihub_private.guard_comment_image_cleanup()
owner to postgres;

revoke all on function
  cocihub_private.lock_comment_image_paths(text[])
from public, anon, authenticated,
     service_role, cocihub_image_reader;

revoke all on function
  cocihub_private.guard_comment_image_references()
from public, anon, authenticated,
     service_role, cocihub_image_reader;

revoke all on function
  cocihub_private.guard_comment_image_cleanup()
from public, anon, authenticated,
     service_role, cocihub_image_reader;


comment on table
  cocihub_private.comment_image_path_guards
is 'Persistent transactional coordination keys.
Not an upload reservation or physical deletion authorization.';

-- Existing enqueue trigger remains in place.
-- Existing processing functions remain restricted.
-- No Storage policies are changed.
-- No physical cleanup is activated.
-- Editing reservations and late uploads require Phase C.2.
