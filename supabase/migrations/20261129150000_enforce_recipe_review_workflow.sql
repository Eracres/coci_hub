-- =========================================================
-- CociHub
-- AUD-142
-- Enforce dedicated recipe review workflow
-- =========================================================


-- =========================================================
-- 1. GENERIC ADMINISTRATIVE STATUS MANAGEMENT
-- =========================================================

create or replace function public.set_recipe_status(
  p_recipe_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  recipe_row public.recipes%rowtype;
  v_admin_id uuid;
begin

  -- AUTHENTICATION AND AUTHORIZATION

  v_admin_id := auth.uid();

  if v_admin_id is null then
    raise exception 'Not authenticated'
      using errcode = '42501';
  end if;

  if not coalesce(public.is_admin(), false) then
    raise exception 'Not authorized'
      using errcode = '42501';
  end if;


  -- VALID TARGET STATUS

  if p_status is null
    or p_status not in (
      'draft',
      'published',
      'archived'
    )
  then

    raise exception 'Invalid recipe status'
      using errcode = '22023';

  end if;


  -- LOAD AND LOCK RECIPE
  -- Preserve concurrency protection from AUD-138.

  select *
  into recipe_row
  from public.recipes
  where id = p_recipe_id
  for no key update;


  if not found then

    raise exception 'Recipe not found'
      using errcode = 'P0002';

  end if;


  -- ENFORCE DEDICATED REVIEW WORKFLOW

  if recipe_row.status =
    'pending_review'::public.recipe_status
  then

    raise exception
      'Pending review recipes must use the dedicated review workflow'
      using errcode = '22023';

  end if;


  -- PUBLISH

  if p_status = 'published' then

    perform public.assert_recipe_is_ready_for_publication(
      p_recipe_id
    );

    update public.recipes
    set
      status = 'published'::public.recipe_status,
      published_at = now()
    where id = p_recipe_id;

    return;

  end if;


  -- RETURN TO DRAFT

  if p_status = 'draft' then

    update public.recipes
    set
      status = 'draft'::public.recipe_status,
      published_at = null
    where id = p_recipe_id;

    return;

  end if;


  -- ARCHIVE

  if p_status = 'archived' then

    update public.recipes
    set
      status = 'archived'::public.recipe_status
    where id = p_recipe_id;

    return;

  end if;

end;
$function$;


-- =========================================================
-- 2. DEDICATED RECIPE APPROVAL
--
-- Approval must no longer delegate to the generic
-- administrative status function.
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

  -- AUTHENTICATION AND AUTHORIZATION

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


  -- VALIDATE CURRENT STATE

  if v_status is distinct from
    'pending_review'::public.recipe_status
  then

    raise exception
      'Only pending review recipes can be approved'
      using errcode = '22023';

  end if;


  -- VALIDATE PUBLICATION REQUIREMENTS

  perform public.assert_recipe_is_ready_for_publication(
    p_recipe_id
  );


  -- APPROVE AND PUBLISH ATOMICALLY

  update public.recipes
  set
    status = 'published'::public.recipe_status,
    published_at = now(),
    reviewed_at = now(),
    reviewed_by = v_admin_id,
    review_notes = null
  where id = p_recipe_id;

end;
$function$;


-- =========================================================
-- 3. FUNCTION OWNERSHIP
-- =========================================================

alter function public.set_recipe_status(uuid, text)
owner to postgres;

alter function public.approve_recipe_review(uuid)
owner to postgres;


-- =========================================================
-- 4. EXECUTION PERMISSIONS
-- =========================================================

revoke all
on function public.set_recipe_status(uuid, text)
from public, anon, authenticated;

grant execute
on function public.set_recipe_status(uuid, text)
to authenticated;


revoke all
on function public.approve_recipe_review(uuid)
from public, anon, authenticated;

grant execute
on function public.approve_recipe_review(uuid)
to authenticated;


-- =========================================================
-- 5. DOCUMENTATION
-- =========================================================

comment on function public.set_recipe_status(uuid, text)
is
  'Administrative recipe status management.
   Pending review recipes must use dedicated review RPCs.';


comment on function public.approve_recipe_review(uuid)
is
  'Validates and publishes pending review recipes atomically,
   recording the authenticated administrator as reviewer.';