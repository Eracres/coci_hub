-- CociHub 16.09.03 D -- apply manually only to CociHub-TEST (vvceibaxtpljppibrwyk).
-- Read retained moderation decisions, technical reopen records, and count
-- retained catalog suggestions with reviewed_at. No new recorder or history.
begin;

create function public.admin_get_audit_v1(p_days integer)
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
    raise exception 'Invalid audit period' using errcode = '22023';
  end if;
  v_start := v_today - (p_days - 1);
  v_start_at := v_start::timestamp at time zone 'Europe/Madrid';

  with moderation as (
    select id, event_type, occurred_at
    from cocihub_private.comment_moderation_history
    where occurred_at >= v_start_at and occurred_at <= v_observed_at
      and event_type in ('hidden', 'restored', 'deleted')
  ), reopened as (
    select id, reopened_at as occurred_at
    from cocihub_private.comment_image_reconciliation_history
    where reopened_at >= v_start_at and reopened_at <= v_observed_at
  ), counts as (
    select count(*) filter (where event_type = 'hidden') as hidden,
           count(*) filter (where event_type = 'restored') as restored,
           count(*) filter (where event_type = 'deleted') as deleted
    from moderation
  ), recent as (
    select kind, occurred_at, id
    from (
      select event_type as kind, occurred_at, id from moderation
      union all
      select 'image_reopened'::text, occurred_at, id from reopened
    ) events
    order by occurred_at desc, kind, id
    limit 20
  )
  select jsonb_build_object(
    'days', p_days, 'today', v_today, 'start', v_start,
    'observedAt', v_observed_at,
    'hidden', c.hidden, 'restored', c.restored, 'deleted', c.deleted,
    'imageReopened', (select count(*) from reopened),
    'catalogReviewsRetained', (
      select count(*) from public.food_catalog_suggestions
      where reviewed_at >= v_start_at and reviewed_at <= v_observed_at
    ),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object('kind', kind, 'occurredAt', occurred_at)
        order by occurred_at desc, kind, id)
      from recent
    ), '[]'::jsonb)
  ) into v_result
  from counts c;

  return v_result;
end;
$function$;

revoke all on function public.admin_get_audit_v1(integer) from public, anon, authenticated, service_role;
grant execute on function public.admin_get_audit_v1(integer) to authenticated;
comment on function public.admin_get_audit_v1(integer) is 'Admin read-only retained comment moderation and technical image reopening records (latest 20, no identities), plus retained catalog review count. Partial history, not a global audit log.';
commit;
