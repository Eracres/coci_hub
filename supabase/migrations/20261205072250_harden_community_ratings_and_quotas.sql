
-- ========================================================
-- CociHub
-- Audit 12 - Ratings and community participation quotas
--
-- Rating mutations: 60 per user / one-hour window.
-- Comment publications: 10 per user / one-hour window.
--
-- Preserve existing rating and comment RPC contracts.
-- Preserve atomic publication and image reservations.
-- No historical data deletion.
-- ========================================================


-- ========================================================
-- 1. MIGRATION SAFETY GUARDS
-- ========================================================

do $migration$
declare

  v_expected record;
  v_function regprocedure;

begin

  if current_user <> 'postgres' then
    raise exception 'Owner migration required';
  end if;

  if to_regprocedure(
    'public.get_published_recipe_author(uuid)'
  ) is null then
    raise exception 'Author attribution infrastructure missing';
  end if;

  if to_regclass(
    'cocihub_private.comment_image_cleanup_queue'
  ) is null then
    raise exception 'Comment cleanup infrastructure missing';
  end if;

  if to_regclass(
    'cocihub_private.food_suggestion_quota'
  ) is null then
    raise exception 'Food suggestion quota infrastructure missing';
  end if;

  if to_regclass(
    'cocihub_private.community_participation_quota'
  ) is not null then
    raise exception 'Community participation quota already exists';
  end if;


  -- Verify audited SQL definitions before modification.

  for v_expected in

    select *
    from (
      values

        (
          'public.set_recipe_rating(uuid,integer)',
          '70c070ca7e956536b1073f2f978f0008'
        ),

        (
          'public.delete_recipe_rating(uuid)',
          '9b302bdb6cc823d03e6273fe839f610f'
        ),

        (
          'public.get_recipe_rating_summary(uuid)',
          '6b3d1ba60832f27f7bf92f547db31d09'
        ),

        (
          'public.get_recipe_rating_summaries(uuid[])',
          '4ca0be6cd2cb15699464450446919c2d'
        ),

        (
          'public.add_recipe_comment(uuid,text)',
          '4f978bcf221f78584f38cba19e6f53dd'
        ),

        (
          'public.finalize_recipe_comment_publication(uuid)',
          '791bc27a926ab22f7e81ea7010f3e92d'
        ),

        (
          'public.reserve_recipe_comment_publication(uuid,text,text[])',
          'df2e02ff5cb35fd377d28c8a85fc1fb4'
        ),

        (
          'public.submit_food_catalog_suggestion(text,text)',
          '221c0be6d826b8f47b2e16f07bf8df84'
        )

    ) as expected(signature, fingerprint)

  loop

    v_function := to_regprocedure(
      v_expected.signature
    );

    if v_function is null then

      raise exception
        'Required function missing: %',
        v_expected.signature;

    end if;

    if md5(
      pg_get_functiondef(v_function::oid)
    ) is distinct from v_expected.fingerprint then

      raise exception
        'Audited function definition changed: %',
        v_expected.signature;

    end if;

  end loop;


  -- Preserve the existing rating integrity constraints.

  if not exists (

    select 1
    from pg_constraint

    where conrelid =
      'public.recipe_ratings'::regclass

      and conname =
        'recipe_ratings_recipe_user_unique'

      and convalidated

  ) then

    raise exception 'Rating uniqueness constraint missing';

  end if;


  if not exists (

    select 1
    from pg_constraint

    where conrelid =
      'public.recipe_ratings'::regclass

      and conname =
        'recipe_ratings_rating_check'

      and convalidated

  ) then

    raise exception 'Rating range constraint missing';

  end if;


  if exists (

    select 1
    from pg_class

    where oid in (
      'public.recipe_ratings'::regclass,
      'public.recipe_comments'::regclass
    )

    and not relrowsecurity

  ) then

    raise exception 'Community RLS must remain enabled';

  end if;


  -- Ordinary API roles must not bypass controlled writes.

  if exists (

    select 1

    from pg_roles r

    cross join (
      values

        ('public.recipe_ratings'::regclass),
        ('public.recipe_comments'::regclass)

    ) as relations(relation_oid)

    where r.rolname in ('anon', 'authenticated')

      and (

        has_any_column_privilege(
          r.oid,
          relations.relation_oid,
          'INSERT'
        )

        or has_any_column_privilege(
          r.oid,
          relations.relation_oid,
          'UPDATE'
        )

        or has_table_privilege(
          r.oid,
          relations.relation_oid,
          'DELETE'
        )

        or has_table_privilege(
          r.oid,
          relations.relation_oid,
          'TRUNCATE'
        )

      )

  ) then

    raise exception 'Unexpected community write privilege';

  end if;


  -- Do not silently remove historical self-ratings.

  lock table public.recipe_ratings
    in share row exclusive mode;

  if exists (

    select 1

    from public.recipe_ratings rr

    join public.recipes r
      on r.id = rr.recipe_id

    where rr.user_id = r.author_id

  ) then

    raise exception
      'Historical self-ratings require explicit migration review';

  end if;

end;
$migration$;


-- ========================================================
-- 2. PRIVATE COMMUNITY QUOTA REGISTER
-- ========================================================

create table cocihub_private.community_participation_quota (

  user_id uuid not null

    references public.profiles(id)
    on delete cascade,

  participation_kind text not null,

  window_started_at timestamptz not null,

  accepted_count integer not null,

  constraint community_participation_quota_pkey

    primary key (
      user_id,
      participation_kind
    ),

  constraint community_participation_quota_kind_check

    check (
      participation_kind in (
        'rating',
        'comment_publication'
      )
    ),

  constraint community_participation_quota_count_check

    check (

      (
        participation_kind = 'rating'

        and accepted_count between 1 and 60
      )

      or

      (
        participation_kind = 'comment_publication'

        and accepted_count between 1 and 10
      )

    )

);


alter table
  cocihub_private.community_participation_quota

owner to postgres;


alter table
  cocihub_private.community_participation_quota

enable row level security;


revoke all on table
  cocihub_private.community_participation_quota

from
  public,
  anon,
  authenticated,
  service_role,
  supabase_auth_admin,
  cocihub_image_reader,
  cocihub_cleanup_worker;


comment on table
  cocihub_private.community_participation_quota

is
  'Private transactional community quotas.
   Independent user and participation-kind counters.
   Fixed one-hour windows starting with the first
   accepted operation. No public direct access.';


-- ========================================================
-- 3. TRANSACTIONAL QUOTA CONSUMPTION
-- ========================================================

create function
  cocihub_private.consume_community_participation_quota(

    p_user_id uuid,

    p_participation_kind text

  )

returns void

language plpgsql

security definer

set search_path = ''

as $function$

declare

  v_limit integer;

  v_now timestamptz;

  v_window_started_at timestamptz;

  v_accepted_count integer;

begin

  if p_user_id is null then

    raise exception 'Quota user is required'
      using errcode = '22023';

  end if;


  v_limit := case p_participation_kind

    when 'rating' then 60

    when 'comment_publication' then 10

    else null

  end;


  if v_limit is null then

    raise exception 'Invalid participation kind'
      using errcode = '22023';

  end if;


  -- Concurrent first operations compete on the
  -- same unique user / participation-kind key.

  insert into
    cocihub_private.community_participation_quota (

      user_id,

      participation_kind,

      window_started_at,

      accepted_count

    )

  values (

    p_user_id,

    p_participation_kind,

    clock_timestamp(),

    1

  )

  on conflict (
    user_id,
    participation_kind
  )

  do nothing;


  if found then

    -- Anchor the initial window after acquiring the
    -- new row, including any concurrent insert wait.

    update
      cocihub_private.community_participation_quota

    set window_started_at = clock_timestamp()

    where user_id = p_user_id

      and participation_kind =
        p_participation_kind;

    return;

  end if;


  -- Serialize operations using the existing quota row.

  select

    q.window_started_at,

    q.accepted_count

  into

    v_window_started_at,

    v_accepted_count

  from
    cocihub_private.community_participation_quota q

  where q.user_id = p_user_id

    and q.participation_kind =
      p_participation_kind

  for update;


  if not found then

    raise exception 'Quota record unavailable'
      using errcode = 'P0002';

  end if;


  -- Read the clock after acquiring the row lock.

  v_now := clock_timestamp();


  if v_now >=
    v_window_started_at + interval '1 hour'

  then

    update
      cocihub_private.community_participation_quota

    set

      window_started_at = v_now,

      accepted_count = 1

    where user_id = p_user_id

      and participation_kind =
        p_participation_kind;

    return;

  end if;


  if v_accepted_count >= v_limit then

    raise exception 'Community participation limit exceeded'

      using

        errcode = 'PT429',

        detail = p_participation_kind;

  end if;


  update
    cocihub_private.community_participation_quota

  set accepted_count = v_accepted_count + 1

  where user_id = p_user_id

    and participation_kind =
      p_participation_kind;

end;

$function$;


alter function
  cocihub_private.consume_community_participation_quota(
    uuid,
    text
  )

owner to postgres;


revoke all on function
  cocihub_private.consume_community_participation_quota(
    uuid,
    text
  )

from
  public,
  anon,
  authenticated,
  service_role,
  supabase_auth_admin,
  cocihub_image_reader,
  cocihub_cleanup_worker;


-- ========================================================
-- 4. HARDEN THE EXISTING RATING RPC
-- ========================================================

create or replace function public.set_recipe_rating(

  p_recipe_id uuid,

  p_rating integer

)

returns void

language plpgsql

security definer

set search_path = ''

as $function$

declare

  v_user_id uuid := auth.uid();

  v_recipe_status public.recipe_status;

  v_recipe_author uuid;

begin

  if v_user_id is null then

    raise exception 'Not authenticated'
      using errcode = '42501';

  end if;


  if p_rating is null

    or p_rating not between 1 and 5

  then

    raise exception 'Recipe rating must be between 1 and 5'
      using errcode = '22023';

  end if;


  if not exists (

    select 1

    from public.profiles

    where id = v_user_id

  ) then

    raise exception 'User profile not found'
      using errcode = 'P0002';

  end if;


  -- Serialize rating creation against changes to
  -- recipe publication status and ownership.

  select

    r.status,

    r.author_id

  into

    v_recipe_status,

    v_recipe_author

  from public.recipes r

  where r.id = p_recipe_id

  for share;


  if not found then

    raise exception 'Recipe not found'
      using errcode = 'P0002';

  end if;


  if v_recipe_status <> 'published'::public.recipe_status then

    raise exception 'Only published recipes can be rated'
      using errcode = '22023';

  end if;


  -- No administrator exception.

  if v_recipe_author = v_user_id then

    raise exception 'Authors cannot rate their own recipes'
      using errcode = 'PT403';

  end if;


  -- The unique key preserves one rating per user
  -- and recipe, including concurrent submissions.
  --
  -- Repeating the same rating does not update
  -- updated_at and does not consume quota.

  insert into public.recipe_ratings as rr (

    recipe_id,

    user_id,

    rating

  )

  values (

    p_recipe_id,

    v_user_id,

    p_rating::smallint

  )

  on conflict (
    recipe_id,
    user_id
  )

  do update

  set

    rating = excluded.rating,

    updated_at = clock_timestamp()

  where rr.rating is distinct from excluded.rating;


  -- FOUND is false when ON CONFLICT detects an
  -- unchanged rating and skips the update.

  if found then

    perform
      cocihub_private.consume_community_participation_quota(

        v_user_id,

        'rating'

      );

  end if;


  -- A quota exception rolls back the rating mutation.

end;

$function$;


alter function public.set_recipe_rating(
  uuid,
  integer
)

owner to postgres;


revoke all on function public.set_recipe_rating(
  uuid,
  integer
)

from
  public,
  anon,
  authenticated,
  service_role,
  supabase_auth_admin,
  cocihub_image_reader,
  cocihub_cleanup_worker;


grant execute on function public.set_recipe_rating(
  uuid,
  integer
)

to authenticated;


comment on function public.set_recipe_rating(
  uuid,
  integer
)

is
  'Create or update an authenticated user rating.
   Published recipes only. Self-ratings prohibited.
   Effective mutations consume the rating quota.
   Identical ratings are idempotent.';


-- ========================================================
-- 5. KEEP RATING WITHDRAWAL AVAILABLE
--
-- Preserve the existing function body.
-- No consumption or refund of quota on withdrawal.
-- ========================================================

revoke all on function public.delete_recipe_rating(
  uuid
)

from
  public,
  anon,
  authenticated,
  service_role,
  supabase_auth_admin,
  cocihub_image_reader,
  cocihub_cleanup_worker;


grant execute on function public.delete_recipe_rating(
  uuid
)

to authenticated;


comment on function public.delete_recipe_rating(
  uuid
)

is
  'Withdraw the authenticated user own rating.
   Withdrawal is always available, including
   when the rating quota is exhausted.
   No quota refund or consumption.';


-- ========================================================
-- 6. SHARED COMMENT PUBLICATION QUOTA
--
-- Both text and atomic image publications insert
-- into public.recipe_comments.
--
-- Only actual insertions consume quota.
-- Edits, deletions and successful finalization
-- retries do not consume additional quota.
-- ========================================================

create function
  cocihub_private.enforce_comment_publication_quota()

returns trigger

language plpgsql

security definer

set search_path = ''

as $function$

begin

  perform
    cocihub_private.consume_community_participation_quota(

      new.user_id,

      'comment_publication'

    );

  return null;

end;

$function$;


alter function
  cocihub_private.enforce_comment_publication_quota()

owner to postgres;


revoke all on function
  cocihub_private.enforce_comment_publication_quota()

from
  public,
  anon,
  authenticated,
  service_role,
  supabase_auth_admin,
  cocihub_image_reader,
  cocihub_cleanup_worker;


create trigger recipe_comments_enforce_publication_quota

after insert

on public.recipe_comments

for each row

execute function
  cocihub_private.enforce_comment_publication_quota();


comment on trigger
  recipe_comments_enforce_publication_quota

on public.recipe_comments

is
  'Shared publication quota for text and image comments.
   Consumption and comment insertion are transactional.';


-- ========================================================
-- 7. RELOAD POSTGREST SCHEMA CACHE
-- ========================================================

notify pgrst, 'reload schema';
