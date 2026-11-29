-- =========================================================
-- CociHub
-- AUD-142.2.4.1
-- Secure notification delivery context
-- =========================================================


-- =========================================================
-- 1. LOAD NOTIFICATION DELIVERY CONTEXT
-- =========================================================

create function public.get_notification_delivery_context(

  p_notification_id uuid,

  p_lease_token uuid

)

returns table (

  notification_id uuid,

  author_id uuid,

  author_email text,

  author_display_name text,

  author_username text

)

language plpgsql
volatile
security definer
set search_path = ''
as $function$
begin

  return query

  select

    notification.id,

    notification.author_id,

    case

      when notification.event_type in (
        'recipe_approved',
        'recipe_returned'
      )

        then auth_user.email::text

      else null::text

    end,

    profile.display_name::text,

    profile.username::text

  from cocihub_private.notification_outbox
    as notification

  left join public.profiles
    as profile

    on profile.id =
      notification.author_id

  left join auth.users
    as auth_user

    on auth_user.id =
      notification.author_id

  where notification.id =
    p_notification_id

    and notification.status =
      'processing'

    and notification.lease_token =
      p_lease_token

    and notification.lease_expires_at
      > clock_timestamp();


  if not found then

    raise exception
      'Notification reservation is invalid or expired'
      using errcode = '55000';

  end if;

end;
$function$;


-- =========================================================
-- 2. OWNERSHIP
-- =========================================================

alter function
  public.get_notification_delivery_context(
    uuid, uuid
  )
owner to postgres;


-- =========================================================
-- 3. EXECUTION PERMISSIONS
-- =========================================================

revoke all

on function
  public.get_notification_delivery_context(
    uuid, uuid
  )

from public, anon, authenticated, service_role;


grant execute

on function
  public.get_notification_delivery_context(
    uuid, uuid
  )

to service_role;


-- =========================================================
-- 4. DOCUMENTATION
-- =========================================================

comment on function
  public.get_notification_delivery_context(
    uuid, uuid
  )

is
  'Returns the delivery context of a notification only
   when the trusted processor holds a valid unexpired
   reservation. Author email is omitted for notifications
   addressed to administration.';