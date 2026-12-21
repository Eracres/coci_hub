-- CociHub 16.09.03 B — execute only in CociHub-TEST (vvceibaxtpljppibrwyk).
-- Additive, read-only aggregate RPC. No table/policy/data changes.
-- Current role=user; retained originals, not actions, sessions or unique visitors.
begin;

create function public.admin_get_community_v1(p_days integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_observed_at timestamptz := statement_timestamp();
  v_today date := (v_observed_at at time zone 'Europe/Madrid')::date;
  v_start date;
  v_start_at timestamptz;
  v_result jsonb;
begin
  if auth.uid() is null or public.is_admin() is not true then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_days is null or p_days not in (7, 30, 90) then
    raise exception 'Invalid community period' using errcode = '22023';
  end if;
  v_start := v_today - (p_days - 1);
  v_start_at := v_start::timestamp at time zone 'Europe/Madrid';

  with profile_stats as (
    select count(*) as total,
           count(*) filter (where role = 'user') as community,
           count(*) filter (where created_at >= v_start_at and created_at <= v_observed_at) as new_total,
           count(*) filter (where role = 'user' and created_at >= v_start_at and created_at <= v_observed_at) as new_community
    from public.profiles
  ), activity_rows as (
    select c.user_id as actor, 'comment'::text as kind, c.is_hidden as hidden
    from public.recipe_comments c
    join public.profiles p on p.id = c.user_id and p.role = 'user'
    where c.created_at >= v_start_at and c.created_at <= v_observed_at
    union all
    select r.user_id, 'rating'::text, false
    from public.recipe_ratings r
    join public.profiles p on p.id = r.user_id and p.role = 'user'
    where r.created_at >= v_start_at and r.created_at <= v_observed_at
    union all
    select r.author_id, 'recipe'::text, false
    from public.recipes r
    join public.profiles p on p.id = r.author_id and p.role = 'user'
    where r.created_at >= v_start_at and r.created_at <= v_observed_at
  ), counts as (
    select count(distinct actor) as participating,
           count(*) filter (where kind = 'comment') as comments,
           count(*) filter (where kind = 'comment' and hidden) as hidden_comments,
           count(*) filter (where kind = 'rating') as ratings,
           count(*) filter (where kind = 'recipe') as recipes,
           count(*) filter (where kind in ('comment', 'rating')) as interactions
    from activity_rows
  )
  select jsonb_build_object(
    'days', p_days, 'today', v_today, 'start', v_start,
    'profilesTotal', p.total, 'profilesCommunity', p.community,
    'newProfilesTotal', p.new_total, 'newProfilesCommunity', p.new_community,
    'participatingProfiles', c.participating,
    'commentsRetained', c.comments, 'commentsHidden', c.hidden_comments,
    'ratingsRetained', c.ratings, 'recipesCreated', c.recipes,
    'interactionsRetained', c.interactions, 'favorites', null::integer
  ) into v_result
  from profile_stats p cross join counts c;
  return v_result;
end;
$function$;

revoke all on function public.admin_get_community_v1(integer) from public, anon, authenticated, service_role;
grant execute on function public.admin_get_community_v1(integer) to authenticated;
comment on function public.admin_get_community_v1(integer) is 'TEST-first admin aggregate of retained original contributions, current user role, Madrid calendar days. No identities returned; favorites unmeasured.';
commit;
