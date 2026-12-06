-- Audit 14: Protect attached main recipe images against deletion.

do $$
begin

    if not exists (
        select 1
        from supabase_migrations.schema_migrations
        where version = '20261205144618'
    ) then
        raise exception 'Previous integrity migration missing';
    end if;

    if not exists (
        select 1
        from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname = 'recipe_images_admin_delete_v2'
          and cmd = 'DELETE'
    ) or not exists (
        select 1
        from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname = 'recipe_images_community_delete'
          and cmd = 'DELETE'
    ) then
        raise exception 'Unexpected Storage policy baseline';
    end if;

end;
$$;

create function public.can_delete_detached_recipe_image(
    p_path text
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
    v_user_id uuid;
    v_recipe_id uuid;
    v_admin boolean;
begin

    v_user_id := auth.uid();

    if v_user_id is null or p_path is null then
        return false;
    end if;

    -- Restrict operations to canonical main image paths.

    if p_path !~
        '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main[.](jpg|jpeg|png|webp)$'
    then
        return false;
    end if;

    v_recipe_id := split_part(p_path, '/', 2)::uuid;

    v_admin := coalesce(public.is_admin(), false);

    -- Coordinate with existing recipe editing and
    -- publication operations through the parent row.

    perform 1
    from public.recipes r
    where r.id = v_recipe_id
      and (
          v_admin
          or (
              r.author_id = v_user_id
              and r.status = 'draft'::public.recipe_status
          )
      )
    for no key update;

    -- Only administrators may clean objects belonging
    -- to recipes that have already been deleted.

    if not found and not v_admin then
        return false;
    end if;

    -- Never authorize deletion while the path remains
    -- referenced by any recipe or elaboration step.

    if exists (
        select 1
        from public.recipes r
        where r.image_path = p_path
    ) or exists (
        select 1
        from public.recipe_steps s
        where s.image_path = p_path
    ) then
        return false;
    end if;

    return true;

end;
$$;

alter function public.can_delete_detached_recipe_image(text)
owner to postgres;

revoke all on function
    public.can_delete_detached_recipe_image(text)
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker;

grant execute on function
    public.can_delete_detached_recipe_image(text)
to authenticated;

-- Existing permissive authorization policies remain.
-- This additional restrictive policy prevents them
-- from authorizing the deletion of attached images.

create policy recipe_images_block_attached_delete
on storage.objects
as restrictive
for delete
to authenticated
using (
    bucket_id <> 'recipe-images'
    or public.can_delete_detached_recipe_image(name)
);

notify pgrst, 'reload schema';
