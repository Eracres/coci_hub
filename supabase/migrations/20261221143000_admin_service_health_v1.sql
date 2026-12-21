-- CociHub 16.09.03 C — manually apply only in CociHub-TEST (vvceibaxtpljppibrwyk).
-- Aggregate telemetry only. No queue processing, scheduling changes or table grants.
begin;

create function public.admin_get_service_health_v1()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
begin
  if auth.uid() is null or public.is_admin() is not true then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  with comments as (
    select count(*) as total,
           count(*) filter (where status = 'pending') as pending,
           count(*) filter (where status = 'processing') as processing,
           count(*) filter (where status = 'completed') as completed,
           count(*) filter (where status = 'failed') as failed,
           count(*) filter (where status is null or status not in ('pending','processing','completed','failed')) as other
    from cocihub_private.comment_image_cleanup_queue
  ), recipes as (
    select count(*) as total,
           count(*) filter (where status = 'pending') as pending,
           count(*) filter (where status = 'processing') as processing,
           count(*) filter (where status = 'completed') as completed,
           count(*) filter (where status = 'failed') as failed,
           count(*) filter (where status is null or status not in ('pending','processing','completed','failed')) as other
    from cocihub_private.recipe_image_cleanup_queue
  ), notifications as (
    select count(*) as total,
           count(*) filter (where status = 'pending') as pending,
           count(*) filter (where status = 'processing') as processing,
           count(*) filter (where status = 'sent') as sent,
           count(*) filter (where status = 'failed') as failed,
           count(*) filter (where status is null or status not in ('pending','processing','sent','failed')) as other
    from cocihub_private.notification_outbox
  ), schedules as (
    select case when count(*) filter (where jobname = 'cocihub-comment-image-reconciliation') = 1
                then bool_or(active) filter (where jobname = 'cocihub-comment-image-reconciliation') end as comment_active,
           case when count(*) filter (where jobname = 'cocihub-recipe-image-reconciliation') = 1
                then bool_or(active) filter (where jobname = 'cocihub-recipe-image-reconciliation') end as recipe_active
    from cron.job
    where jobname in ('cocihub-comment-image-reconciliation','cocihub-recipe-image-reconciliation')
  )
  select jsonb_build_object(
    'commentCleanup', to_jsonb(c),
    'recipeCleanup', to_jsonb(r),
    'notifications', to_jsonb(n),
    'notificationCutoverRecorded', exists (
      select 1 from cocihub_private.notification_cutover
      where singleton is true and activated_at is not null
    ),
    'commentCronActive', s.comment_active,
    'recipeCronActive', s.recipe_active
  ) into v_result
  from comments c cross join recipes r cross join notifications n cross join schedules s;

  return v_result;
end;
$function$;

revoke all on function public.admin_get_service_health_v1() from public, anon, authenticated, service_role;
grant execute on function public.admin_get_service_health_v1() to authenticated;
comment on function public.admin_get_service_health_v1() is 'Admin-only point-in-time aggregate queue counts and exact cron configuration. No identities, payload, output logs or provider delivery evidence. Does not run any worker.';
commit;
