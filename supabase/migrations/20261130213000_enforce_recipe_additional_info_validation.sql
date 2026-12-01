-- =========================================================
-- CociHub
-- AUD-145
-- Enforce recipe additional information validation
-- =========================================================


-- =========================================================
-- 1. DATABASE LENGTH CONSTRAINTS
-- =========================================================

alter table public.recipes
add constraint recipes_tips_length_check
check (
  tips is null
  or char_length(tips) <= 2500
);


alter table public.recipes
add constraint recipes_substitutions_length_check
check (
  substitutions is null
  or char_length(substitutions) <= 2500
);


alter table public.recipes
add constraint recipes_storage_length_check
check (
  storage is null
  or char_length(storage) <= 2500
);


alter table public.recipes
add constraint recipes_freezing_length_check
check (
  freezing is null
  or char_length(freezing) <= 2500
);


alter table public.recipes
add constraint recipes_reheating_length_check
check (
  reheating is null
  or char_length(reheating) <= 2500
);


alter table public.recipes
add constraint recipes_source_title_length_check
check (
  source_title is null
  or char_length(source_title) <= 180
);


alter table public.recipes
add constraint recipes_source_author_length_check
check (
  source_author is null
  or char_length(source_author) <= 120
);


alter table public.recipes
add constraint recipes_source_page_length_check
check (
  source_page is null
  or char_length(source_page) <= 30
);


alter table public.recipes
add constraint recipes_source_url_length_check
check (
  source_url is null
  or char_length(source_url) <= 2000
);


alter table public.recipes
add constraint recipes_source_notes_length_check
check (
  source_notes is null
  or char_length(source_notes) <= 1500
);



-- =========================================================
-- 2. SOURCE URL PROTECTION
-- =========================================================

alter table public.recipes
add constraint recipes_source_url_format_check
check (

  source_url is null

  or source_url = ''

  or (

    source_url ~*
      $regex$^https?://([[:alnum:]][[:alnum:].-]*|\[[0-9a-f:.]+\])(:[0-9]{1,5})?([/?#]|$)$regex$

    and source_url !~ '[[:space:][:cntrl:]]'

    and strpos(source_url, chr(92)) = 0

  )

);


-- =========================================================
-- 3. CURRENT COMMUNITY RPC
-- =========================================================

create or replace function public.update_my_recipe_additional_info(

  p_recipe_id uuid,
  p_tips text,
  p_substitutions text,
  p_storage text,
  p_freezing text,
  p_reheating text,
  p_source_type text,
  p_source_title text,
  p_source_author text,
  p_source_page text,
  p_source_url text,
  p_source_notes text

)

returns void

language plpgsql

security definer

set search_path = ''

as $function$

declare

  v_source_type_text text;

  v_source_type public.recipe_source_type;

begin

  -- Authorization and concurrency protection.

  if public.lock_recipe_for_edit(p_recipe_id)
    is not true
  then

    raise exception 'Not authorized'
      using errcode = '42501';

  end if;


  -- Normalize and validate source type.

  v_source_type_text :=
    nullif(btrim(p_source_type), '');

  if v_source_type_text is not null

    and v_source_type_text not in (
      'own',
      'family',
      'book',
      'magazine',
      'web',
      'handwritten',
      'other'
    )

  then

    raise exception 'Invalid recipe source type'
      using errcode = '22023';

  end if;

  v_source_type :=
    v_source_type_text::public.recipe_source_type;


  -- Normalize optional fields.
  -- All writes must satisfy the table constraints.

  update public.recipes

  set

    tips =
      nullif(btrim(p_tips), ''),

    substitutions =
      nullif(btrim(p_substitutions), ''),

    storage =
      nullif(btrim(p_storage), ''),

    freezing =
      nullif(btrim(p_freezing), ''),

    reheating =
      nullif(btrim(p_reheating), ''),

    source_type =
      v_source_type,

    source_title =
      nullif(btrim(p_source_title), ''),

    source_author =
      nullif(btrim(p_source_author), ''),

    source_page =
      nullif(btrim(p_source_page), ''),

    source_url =
      nullif(btrim(p_source_url), ''),

    source_notes =
      nullif(btrim(p_source_notes), '')

  where id = p_recipe_id;

end;

$function$;


-- =========================================================
-- 4. CURRENT RPC PERMISSIONS
-- =========================================================

revoke all on function
public.update_my_recipe_additional_info(
  uuid, text, text, text, text, text,
  text, text, text, text, text, text
)
from public, anon, authenticated, service_role;

grant execute on function
public.update_my_recipe_additional_info(
  uuid, text, text, text, text, text,
  text, text, text, text, text, text
)
to authenticated;


-- =========================================================
-- 5. RETIRE LEGACY RPC ACCESS
-- =========================================================

revoke all on function
public.update_my_recipe_additional_info(
  uuid, text, text, text, text, text
)
from public, anon, authenticated, service_role;

comment on function
public.update_my_recipe_additional_info(
  uuid, text, text, text, text, text
)
is 'Deprecated overload. Client execution revoked by AUD-145.';
