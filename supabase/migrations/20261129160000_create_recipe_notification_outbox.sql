-- =========================================================
-- CociHub
-- AUD-142.2.1 / AUD-142.2.2
-- Transactional notification outbox
-- =========================================================


-- =========================================================
-- 1. PRIVATE SCHEMA
-- =========================================================

create schema cocihub_private
authorization postgres;

revoke all
on schema cocihub_private
from public, anon, authenticated, service_role;


-- =========================================================
-- 2. NOTIFICATION OUTBOX
-- =========================================================

create table cocihub_private.notification_outbox (

  id uuid primary key
    default gen_random_uuid(),

  event_type text not null,

  recipe_id uuid not null
    references public.recipes(id)
    on delete cascade,

  author_id uuid not null,

  recipe_title text not null,

  recipe_slug text not null,

  submission_type text,

  review_notes text,

  status text not null
    default 'pending',

  attempt_count integer not null
    default 0,

  available_at timestamptz not null
    default now(),

  created_at timestamptz not null
    default now(),

  sent_at timestamptz,


  -- EVENT VALIDATION

  constraint notification_outbox_event_type_check
    check (
      event_type in (
        'recipe_submitted',
        'recipe_approved',
        'recipe_returned'
      )
    ),


  -- SUBMISSION TYPE VALIDATION

  constraint notification_outbox_submission_type_check
    check (
      (
        event_type = 'recipe_submitted'
        and submission_type is not null
        and submission_type in (
          'new',
          'resubmission'
        )
      )
      or
      (
        event_type <> 'recipe_submitted'
        and submission_type is null
      )
    ),


  -- REVIEW NOTES VALIDATION

  constraint notification_outbox_review_notes_check
    check (
      (
        event_type = 'recipe_returned'
        and review_notes is not null
        and char_length(review_notes)
          between 1 and 1500
      )
      or
      (
        event_type <> 'recipe_returned'
        and review_notes is null
      )
    ),


  -- PROCESSING STATUS VALIDATION

  constraint notification_outbox_status_check
    check (
      status in (
        'pending',
        'processing',
        'sent',
        'failed'
      )
    ),


  -- ATTEMPT VALIDATION

  constraint notification_outbox_attempt_count_check
    check (
      attempt_count >= 0
    ),


  -- DELIVERY DATE VALIDATION

  constraint notification_outbox_sent_at_check
    check (
      (status = 'sent' and sent_at is not null)
      or
      (status <> 'sent' and sent_at is null)
    )

);


-- =========================================================
-- 3. INDEXES
-- =========================================================

create index notification_outbox_pending_idx

on cocihub_private.notification_outbox (
  available_at,
  created_at,
  id
)

where status = 'pending';


create index notification_outbox_recipe_idx

on cocihub_private.notification_outbox (
  recipe_id
);


-- =========================================================
-- 4. TABLE SECURITY
-- =========================================================

alter table cocihub_private.notification_outbox
owner to postgres;

alter table cocihub_private.notification_outbox
enable row level security;


revoke all
on table cocihub_private.notification_outbox
from public, anon, authenticated, service_role;


-- No public or authenticated RLS policies.
-- Access is restricted to internal database operations.


-- =========================================================
-- 5. INTERNAL EVENT REGISTRATION
-- =========================================================

create function cocihub_private.enqueue_recipe_notification(
  p_recipe_id uuid,
  p_event_type text,
  p_submission_type text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
begin

  insert into cocihub_private.notification_outbox (

    event_type,
    recipe_id,
    author_id,
    recipe_title,
    recipe_slug,
    submission_type,
    review_notes

  )

  select

    p_event_type,
    recipe.id,
    recipe.author_id,
    recipe.title,
    recipe.slug,
    p_submission_type,

    case
      when p_event_type = 'recipe_returned'
        then recipe.review_notes
      else null
    end

  from public.recipes as recipe

  where recipe.id = p_recipe_id

    and (

      (
        p_event_type = 'recipe_submitted'
        and recipe.status = 'pending_review'
      )

      or

      (
        p_event_type = 'recipe_approved'
        and recipe.status = 'published'
      )

      or

      (
        p_event_type = 'recipe_returned'
        and recipe.status = 'draft'
      )

    );


  if not found then

    raise exception
      'Recipe notification event does not match recipe state'
      using errcode = '22023';

  end if;

end;
$function$;


alter function
  cocihub_private.enqueue_recipe_notification(
    uuid, text, text
  )
owner to postgres;


revoke all
on function
  cocihub_private.enqueue_recipe_notification(
    uuid, text, text
  )
from public, anon, authenticated, service_role;


-- =========================================================
-- 6. COMMUNITY RECIPE SUBMISSION
-- =========================================================

create or replace function public.submit_my_recipe_for_review(
  p_recipe_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare

  v_user_id uuid;

  v_author_id uuid;

  v_status public.recipe_status;

  v_previous_review_notes text;

  v_submission_type text;

begin

  -- AUTHENTICATION

  v_user_id := auth.uid();

  if v_user_id is null then

    raise exception 'Not authenticated'
      using errcode = '42501';

  end if;


  -- LOAD AND LOCK RECIPE

  select
    recipe.author_id,
    recipe.status,
    recipe.review_notes

  into
    v_author_id,
    v_status,
    v_previous_review_notes

  from public.recipes as recipe

  where recipe.id = p_recipe_id

  for no key update;


  if not found then

    raise exception 'Recipe not found'
      using errcode = 'P0002';

  end if;


  -- OWNERSHIP

  if v_author_id is distinct from v_user_id then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  -- VALIDATE SOURCE STATE

  if v_status is distinct from
    'draft'::public.recipe_status
  then

    raise exception
      'Only draft recipes can be submitted for review'
      using errcode = '22023';

  end if;


  -- VALIDATE RECIPE

  perform public.assert_recipe_is_ready_for_publication(
    p_recipe_id
  );


  -- DETERMINE SUBMISSION TYPE BEFORE CLEARING REVIEW NOTES

  v_submission_type := case

    when nullif(
      btrim(v_previous_review_notes),
      ''
    ) is not null

      then 'resubmission'

    else 'new'

  end;


  -- UPDATE RECIPE

  update public.recipes

  set
    status = 'pending_review'::public.recipe_status,
    submitted_at = now(),
    reviewed_at = null,
    reviewed_by = null,
    review_notes = null,
    published_at = null

  where id = p_recipe_id;


  -- REGISTER NOTIFICATION IN THE SAME TRANSACTION

  perform cocihub_private.enqueue_recipe_notification(
    p_recipe_id,
    'recipe_submitted',
    v_submission_type
  );

end;
$function$;


-- =========================================================
-- 7. ADMINISTRATIVE RECIPE APPROVAL
-- =========================================================

create or replace function public.approve_recipe_review(
  p_recipe_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare

  v_admin_id uuid;

  v_status public.recipe_status;

begin

  -- AUTHENTICATION

  v_admin_id := auth.uid();

  if v_admin_id is null then

    raise exception 'Not authenticated'
      using errcode = '42501';

  end if;


  if not coalesce(public.is_admin(), false) then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  -- LOAD AND LOCK RECIPE

  select recipe.status

  into v_status

  from public.recipes as recipe

  where recipe.id = p_recipe_id

  for no key update;


  if not found then

    raise exception 'Recipe not found'
      using errcode = 'P0002';

  end if;


  -- VALIDATE SOURCE STATE

  if v_status is distinct from
    'pending_review'::public.recipe_status
  then

    raise exception
      'Only pending review recipes can be approved'
      using errcode = '22023';

  end if;


  -- VALIDATE RECIPE

  perform public.assert_recipe_is_ready_for_publication(
    p_recipe_id
  );


  -- APPROVE RECIPE

  update public.recipes

  set
    status = 'published'::public.recipe_status,
    published_at = now(),
    reviewed_at = now(),
    reviewed_by = v_admin_id,
    review_notes = null

  where id = p_recipe_id;


  -- REGISTER NOTIFICATION IN THE SAME TRANSACTION

  perform cocihub_private.enqueue_recipe_notification(
    p_recipe_id,
    'recipe_approved',
    null
  );

end;
$function$;


-- =========================================================
-- 8. RETURN RECIPE FOR CHANGES
-- =========================================================

create or replace function public.return_recipe_review(
  p_recipe_id uuid,
  p_review_notes text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare

  v_admin_id uuid;

  v_status public.recipe_status;

  v_review_notes text;

begin

  -- AUTHENTICATION

  v_admin_id := auth.uid();

  if v_admin_id is null then

    raise exception 'Not authenticated'
      using errcode = '42501';

  end if;


  if not coalesce(public.is_admin(), false) then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  -- REVIEW NOTES VALIDATION

  v_review_notes := nullif(
    btrim(p_review_notes),
    ''
  );


  if v_review_notes is null then

    raise exception 'Review notes are required'
      using errcode = '22023';

  end if;


  if char_length(v_review_notes) > 1500 then

    raise exception 'Review notes are too long'
      using errcode = '22023';

  end if;


  -- LOAD AND LOCK RECIPE

  select recipe.status

  into v_status

  from public.recipes as recipe

  where recipe.id = p_recipe_id

  for no key update;


  if not found then

    raise exception 'Recipe not found'
      using errcode = 'P0002';

  end if;


  -- VALIDATE SOURCE STATE

  if v_status is distinct from
    'pending_review'::public.recipe_status
  then

    raise exception
      'Only pending review recipes can be returned'
      using errcode = '22023';

  end if;


  -- RETURN TO AUTHOR

  update public.recipes

  set
    status = 'draft'::public.recipe_status,
    reviewed_at = now(),
    reviewed_by = v_admin_id,
    review_notes = v_review_notes,
    published_at = null

  where id = p_recipe_id;


  -- REGISTER NOTIFICATION IN THE SAME TRANSACTION

  perform cocihub_private.enqueue_recipe_notification(
    p_recipe_id,
    'recipe_returned',
    null
  );

end;
$function$;


-- =========================================================
-- 9. RPC OWNERSHIP AND PERMISSIONS
-- =========================================================

alter function public.submit_my_recipe_for_review(uuid)
owner to postgres;

alter function public.approve_recipe_review(uuid)
owner to postgres;

alter function public.return_recipe_review(uuid, text)
owner to postgres;


revoke all
on function public.submit_my_recipe_for_review(uuid)
from public, anon, authenticated;

revoke all
on function public.approve_recipe_review(uuid)
from public, anon, authenticated;

revoke all
on function public.return_recipe_review(uuid, text)
from public, anon, authenticated;


grant execute
on function public.submit_my_recipe_for_review(uuid)
to authenticated;

grant execute
on function public.approve_recipe_review(uuid)
to authenticated;

grant execute
on function public.return_recipe_review(uuid, text)
to authenticated;


-- =========================================================
-- 10. DOCUMENTATION
-- =========================================================

comment on schema cocihub_private
is
  'Internal CociHub database infrastructure.';


comment on table cocihub_private.notification_outbox
is
  'Persistent notification events registered atomically
   with recipe moderation operations.';


comment on function
  cocihub_private.enqueue_recipe_notification(
    uuid, text, text
  )
is
  'Internal helper for registering validated recipe events
   within the originating database transaction.';