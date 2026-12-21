-- CociHub 16.09.03 A: TEST FIRST. Verify selected project vvceibaxtpljppibrwyk.
-- Aggregates only: no visitor, IP, cookie, referrer URL or user identifier.
-- New private tables and two restricted RPCs. Existing policies/functions untouched.
begin;

create schema cocihub_traffic_private;
revoke all on schema cocihub_traffic_private from public, anon, authenticated, service_role;

create table cocihub_traffic_private.traffic_daily_v1 (
  day date not null,
  kind text not null check (kind in ('home','recipe_index','category_index','recipe','category')),
  content_id uuid not null,
  source text not null check (source in ('direct_unknown','internal','search','social','referral')),
  views bigint not null check (views between 1 and 10000),
  primary key (day,kind,content_id,source),
  check (
    (kind in ('home','recipe_index','category_index') and content_id='00000000-0000-0000-0000-000000000000'::uuid)
    or (kind in ('recipe','category') and content_id<>'00000000-0000-0000-0000-000000000000'::uuid)
  )
);
create table cocihub_traffic_private.traffic_budget_v1 (
  day date primary key,
  accepted integer not null check (accepted between 1 and 10000)
);
alter table cocihub_traffic_private.traffic_daily_v1 enable row level security;
alter table cocihub_traffic_private.traffic_budget_v1 enable row level security;
revoke all on cocihub_traffic_private.traffic_daily_v1, cocihub_traffic_private.traffic_budget_v1
  from public, anon, authenticated, service_role;

-- Callable only by the server's TEST secret credential. No user JWT accepted by the collector.
create function public.record_traffic_pageview_v1(p_kind text,p_content_id uuid,p_source text)
returns text language plpgsql volatile security definer set search_path = ''
as $function$
declare
  v_day date := (now() at time zone 'Europe/Madrid')::date;
  v_budget integer;
  v_id uuid := coalesce(p_content_id,'00000000-0000-0000-0000-000000000000'::uuid);
begin
  if p_kind is null or p_kind not in ('home','recipe_index','category_index','recipe','category')
    or p_source is null or p_source not in ('direct_unknown','internal','search','social','referral') then
    return 'rejected';
  end if;
  if p_kind in ('home','recipe_index','category_index') and p_content_id is not null then
    return 'rejected';
  elsif p_kind='recipe' and (
    p_content_id is null or not exists(select 1 from public.recipes r where r.id=p_content_id and r.status='published')
  ) then return 'rejected';
  elsif p_kind='category' and (
    p_content_id is null or not exists(select 1 from public.categories c where c.id=p_content_id)
  ) then return 'rejected';
  end if;

  -- Serialize the cap by day. If at capacity, no aggregate write occurs.
  insert into cocihub_traffic_private.traffic_budget_v1 as b(day,accepted)
    values (v_day,1)
  on conflict(day) do update set accepted=b.accepted+1 where b.accepted<10000
  returning accepted into v_budget;
  if v_budget is null then return 'capacity'; end if;

  insert into cocihub_traffic_private.traffic_daily_v1 as d(day,kind,content_id,source,views)
    values (v_day,p_kind,v_id,p_source,1)
  on conflict(day,kind,content_id,source) do update set views=d.views+1;

  -- Rolling retention, on first accepted event of a day. Only these new aggregate tables.
  if v_budget=1 then
    delete from cocihub_traffic_private.traffic_daily_v1 where day < v_day-179;
    delete from cocihub_traffic_private.traffic_budget_v1 where day < v_day-179;
  end if;
  return 'recorded';
end;
$function$;
revoke all on function public.record_traffic_pageview_v1(text,uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.record_traffic_pageview_v1(text,uuid,text) to service_role;

create function public.admin_get_traffic_v1(p_days integer)
returns jsonb language plpgsql stable security definer set search_path = ''
as $function$
declare
 v_today date := (now() at time zone 'Europe/Madrid')::date;
 v_start date;
 v_result jsonb;
begin
 if auth.uid() is null or public.is_admin() is not true then raise exception 'Not authorized' using errcode='42501'; end if;
 if p_days is null or p_days not in (7,30,90) then raise exception 'Invalid traffic period' using errcode='22023'; end if;
 v_start := v_today-(p_days-1);

 with scoped as materialized (
   select day,kind,content_id,source,views
   from cocihub_traffic_private.traffic_daily_v1
   where day between v_start-p_days and v_today
 ), daily as (
   select day,sum(views)::bigint as views from scoped group by day
 ), cur as materialized (
   select * from scoped where day>=v_start
 ), paired as (
   select v_start+g.i as day, d.views,
     v_start+g.i-p_days as previous_day, prev.views as previous_views
   from generate_series(0,p_days-1) as g(i)
   left join daily d on d.day=v_start+g.i
   left join daily prev on prev.day=v_start+g.i-p_days
 ), sources as (
   select source,sum(views)::bigint as views from cur group by source
 ), recipe_rank as (
   select r.id,r.title::text as title,r.slug::text as slug,sum(c.views)::bigint as views
   from cur c join public.recipes r on c.kind='recipe' and c.content_id=r.id
   where r.status='published'
   group by r.id,r.title,r.slug order by views desc,r.id limit 5
 ), category_rank as (
   select r.id,r.name::text as title,r.slug::text as slug,sum(c.views)::bigint as views
   from cur c join public.categories r on c.kind='category' and c.content_id=r.id
   group by r.id,r.name,r.slug order by views desc,r.id limit 5
 )
 select jsonb_build_object(
   'days',p_days,'today',v_today,'start',v_start,
   'total',coalesce((select sum(views) from cur),0),
   'previousTotal',coalesce((select sum(previous_views) from paired),0),
   'measuredDays',(select count(views) from paired),
   'previousMeasuredDays',(select count(previous_views) from paired),
   'todayViews',coalesce((select views from daily where day=v_today),0),
   'capacityReached',coalesce((select accepted=10000 from cocihub_traffic_private.traffic_budget_v1 where day=v_today),false),
   'series',(select jsonb_agg(jsonb_build_object('day',day,'views',views,'previousDay',previous_day,'previousViews',previous_views) order by day) from paired),
   'sources',coalesce((select jsonb_agg(jsonb_build_object('source',source,'views',views) order by views desc,source) from sources),'[]'::jsonb),
   'recipes',coalesce((select jsonb_agg(to_jsonb(r) order by r.views desc,r.id) from recipe_rank r),'[]'::jsonb),
   'categories',coalesce((select jsonb_agg(to_jsonb(c) order by c.views desc,c.id) from category_rank c),'[]'::jsonb)
 ) into v_result;
 return v_result;
end;
$function$;
revoke all on function public.admin_get_traffic_v1(integer) from public, anon, authenticated, service_role;
grant execute on function public.admin_get_traffic_v1(integer) to authenticated;
comment on function public.record_traffic_pageview_v1(text,uuid,text) is 'TEST-first aggregate pageviews; bounded daily write, no persistent visitor identifiers.';
comment on function public.admin_get_traffic_v1(integer) is 'Admin aggregates; null days indicate no recorded observations, not verified zero traffic.';
commit;
