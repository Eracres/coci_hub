-- CociHub - Public recipe author attribution.
-- Initial release scope.
-- No public profile expansion.

-- ========================================================
-- 1. VERIFY EXISTING PRIVACY BOUNDARY
-- ========================================================

do $migration$
begin
  if current_user <> 'postgres' then
    raise exception 'Owner migration required';
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.recipes'::regclass
      and conname = 'recipes_author_id_fkey'
      and convalidated
  ) then
    raise exception 'Recipe author relationship unavailable';
  end if;

  if not exists (
    select 1
    from pg_class
    where oid = 'public.profiles'::regclass
      and relrowsecurity
  ) then
    raise exception 'Profile RLS must remain enabled';
  end if;

  if has_column_privilege(
    'anon',
    'public.profiles',
    'display_name',
    'SELECT'
  ) then
    raise exception 'Unexpected anonymous profile access';
  end if;
end;
$migration$;


-- ========================================================
-- 2. MINIMAL PUBLIC AUTHOR CONTRACT
-- ========================================================

create function public.get_published_recipe_author(
  p_recipe_id uuid
)
returns table (
  author_display_name text,
  author_avatar_path text
)
language sql
stable
security definer
set search_path = ''
as $function$

  select

    coalesce(
      nullif(
        regexp_replace(
          p.display_name::text,
          '^[[:space:]]+|[[:space:]]+$',
          '',
          'g'
        ),
        ''
      ),

      nullif(
        btrim(p.username::text),
        ''
      ),

      'Usuario de CociHub'
    )::text as author_display_name,

    case

      when btrim(p.avatar_url) ~ (
        '^' || p.id::text ||
        '/avatar-[0-9]{13}[.](jpg|png|webp)$'
      )

      and exists (

        select 1
        from storage.objects o

        join storage.buckets b
          on b.id = o.bucket_id

        where o.bucket_id = 'profile-avatars'
          and b.public
          and o.name = btrim(p.avatar_url)
          and o.owner_id = p.id::text

      )

      then btrim(p.avatar_url)

      else null

    end as author_avatar_path

  from public.recipes r

  join public.profiles p
    on p.id = r.author_id

  where r.id = p_recipe_id
    and r.status = 'published'::public.recipe_status;

$function$;


-- ========================================================
-- 3. RESTRICT FUNCTION EXECUTION
-- ========================================================

alter function
  public.get_published_recipe_author(uuid)
owner to postgres;

revoke all on function
  public.get_published_recipe_author(uuid)
from public, anon, authenticated,
     service_role, supabase_auth_admin,
     cocihub_image_reader,
     cocihub_cleanup_worker;

grant execute on function
  public.get_published_recipe_author(uuid)
to anon, authenticated;


-- ========================================================
-- 4. DOCUMENT PUBLIC CONTRACT
-- ========================================================

comment on function
  public.get_published_recipe_author(uuid)
is 'Minimal public attribution for a published recipe.
Returns the public display name and a verified local
avatar path. Does not expose private profile settings,
roles, emails or unpublished recipe authors.
External and invalid avatar references return NULL.';

notify pgrst, 'reload schema';

-- No changes to profiles RLS.
-- No changes to recipes RLS.
-- No changes to Storage policies.
-- No changes to existing profile or recipe rows.
-- No public social profiles.
