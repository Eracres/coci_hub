-- Audit 14: Reserved main recipe image workflow.
-- Activation remains disabled pending cleanup and real API acceptance.

do $baseline$
begin

    if md5(pg_get_functiondef(
        'cocihub_private.assert_recipe_image_metadata(uuid,text)'::regprocedure
    )) <> '78a51cc6791ad45d9bb457741418fab2'

    or md5(pg_get_functiondef(
        'cocihub_private.guard_recipe_image_reference()'::regprocedure
    )) <> '8a1cd8b5ea26624998a91a73db730b95'

    or md5(pg_get_functiondef(
        'public.can_read_recipe_image_object(text)'::regprocedure
    )) <> '182334ec0af54f931a7369706fc10a50'

    or md5(pg_get_functiondef(
        'cocihub_private.reserve_recipe_image_upload(uuid,text,text)'::regprocedure
    )) <> 'c5dba372ee0856d274cbd31efe2b4698'

    then
        raise exception 'Unexpected image workflow baseline';
    end if;

    if not exists (
        select 1
        from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname = 'recipe_images_legacy_update_transition'
          and permissive = 'RESTRICTIVE'
          and cmd = 'UPDATE'
    ) then
        raise exception 'Versioned overwrite protection missing';
    end if;

end;
$baseline$;

-- ========================================================
-- PRIVATE ACTIVATION CONTROL
-- ========================================================

create table cocihub_private.recipe_image_workflow_control (
    singleton boolean primary key default true
        check (singleton),
    enabled boolean not null default false
);

alter table cocihub_private.recipe_image_workflow_control
owner to postgres;

alter table cocihub_private.recipe_image_workflow_control
enable row level security;

revoke all on table
    cocihub_private.recipe_image_workflow_control
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker;

insert into cocihub_private.recipe_image_workflow_control (
    singleton, enabled
)
values (true, false);

create index recipe_image_reservations_requester_time_idx
on cocihub_private.recipe_image_upload_reservations (
    requested_by, created_at desc
);

-- ========================================================
-- PUBLIC RESERVATION ENTRY POINT
-- ========================================================

create function public.reserve_recipe_image_upload(
    p_recipe_id uuid,
    p_expected_revision text,
    p_extension text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_user uuid := auth.uid();
    v_now timestamptz;
    v_active bigint;
    v_recent bigint;
begin

    if v_user is null then
        raise exception 'Not authorized'
            using errcode = '42501';
    end if;

    if not exists (
        select 1
        from cocihub_private.recipe_image_workflow_control
        where singleton and enabled
    ) then
        raise exception 'Recipe image workflow disabled'
            using errcode = '55000';
    end if;

    -- Serialize reservations across different recipes
    -- belonging to the same requester.

    perform pg_advisory_xact_lock(
        hashtextextended(
            'cocihub:recipe-image-reservations:' || v_user::text,
            0
        )
    );

    v_now := clock_timestamp();

    select
        count(*) filter (
            where state = 'reserved'
              and expires_at > v_now
        ),
        count(*) filter (
            where created_at > v_now - interval '1 hour'
        )
    into v_active, v_recent
    from cocihub_private.recipe_image_upload_reservations
    where requested_by = v_user;

    if v_active >= 9 then
        raise exception 'Too many active user image reservations'
            using errcode = 'PT429';
    end if;

    if v_recent >= 30 then
        raise exception 'Recipe image reservation hourly limit reached'
            using errcode = 'PT429';
    end if;

    return cocihub_private.reserve_recipe_image_upload(
        p_recipe_id,
        p_expected_revision,
        p_extension
    );

end;
$function$;

-- ========================================================
-- STORAGE INSERT AUTHORIZATION
-- ========================================================

create function public.can_upload_reserved_recipe_image(
    p_name text
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
    v_user uuid := auth.uid();
begin

    if v_user is null or p_name is null then
        return false;
    end if;

    if not exists (
        select 1
        from cocihub_private.recipe_image_workflow_control
        where singleton and enabled
    ) then
        return false;
    end if;

    return exists (
        select 1
        from cocihub_private.recipe_image_upload_reservations q
        join public.recipes r
          on r.id = q.recipe_id
        where q.image_path = p_name
          and q.requested_by = v_user
          and q.state = 'reserved'
          and q.expires_at > clock_timestamp()
          and q.expected_revision = r.image_revision
          and (
              coalesce(public.is_admin(), false)
              or (
                  r.author_id = v_user
                  and r.status = 'draft'::public.recipe_status
              )
          )
    );

end;
$function$;

-- Add the versioned insert branch without removing
-- the existing legacy insert permissions.

create policy recipe_images_reserved_insert
on storage.objects
as permissive
for insert
to authenticated
with check (
    bucket_id = 'recipe-images'
    and storage.allow_any_operation(
        array['object.upload'::text]
    )
    and public.can_upload_reserved_recipe_image(name)
);

alter policy recipe_images_legacy_insert_transition
on storage.objects
with check (
    bucket_id <> 'recipe-images'
    or name ~
        '^recipes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/main[.](jpg|jpeg|png|webp)$'
    or (
        storage.allow_any_operation(
            array['object.upload'::text]
        )
        and public.can_upload_reserved_recipe_image(name)
    )
);

-- The existing restrictive UPDATE policy is unchanged.
-- The existing DELETE guard still rejects versioned paths.

-- ========================================================
-- METADATA AND REFERENCE VALIDATION
-- ========================================================

create or replace function
cocihub_private.assert_recipe_image_metadata(
    p_recipe_id uuid,
    p_path text
)
returns void
language plpgsql
set search_path = ''
as $function$
begin

    if p_recipe_id is null
       or p_path is null
       or p_path !~ (
           '^recipes/' || p_recipe_id::text ||
           '/main(-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?[.](jpg|jpeg|png|webp)$'
       )
    then
        raise exception 'Invalid recipe image path'
            using errcode = '22023';
    end if;

    if split_part(p_path, '/', 3) like 'main-%'
       and not exists (
           select 1
           from cocihub_private.recipe_image_upload_reservations q
           where q.recipe_id = p_recipe_id
             and q.image_path = p_path
             and q.state = 'finalized'
       )
    then
        raise exception 'Recipe image reservation not finalized'
            using errcode = '22023';
    end if;

    if not exists (
        select 1
        from storage.objects
        where bucket_id = 'recipe-images'
          and name = p_path
    ) then
        raise exception 'Recipe image metadata missing'
            using errcode = '22023';
    end if;

end;
$function$;

create or replace function
cocihub_private.guard_recipe_image_reference()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin

    if new.image_path is null then
        return new;
    end if;

    if split_part(new.image_path, '/', 3) like 'main-%' then

        if tg_op = 'INSERT' then
            raise exception 'Versioned image requires an existing recipe'
                using errcode = '22023';
        end if;

        if new.image_path is distinct from old.image_path then

            if not exists (
                select 1
                from cocihub_private.recipe_image_workflow_control
                where singleton and enabled
            ) then
                raise exception 'Recipe image workflow disabled'
                    using errcode = '55000';
            end if;

            if not exists (
                select 1
                from cocihub_private.recipe_image_upload_reservations q
                where q.recipe_id = new.id
                  and q.image_path = new.image_path
                  and q.state = 'finalized'
                  and q.expected_revision = old.image_revision
                  and q.requested_by = auth.uid()
            ) then
                raise exception 'Versioned image attachment not authorized'
                    using errcode = '22023';
            end if;

        end if;

    end if;

    perform cocihub_private.assert_recipe_image_metadata(
        new.id, new.image_path
    );

    return new;

end;
$function$;

-- Preserve all other publication requirements.
-- Extend only the canonical image path expression.

do $constraint$
declare
    v_definition text;
    v_old constant text :=
        '/main[.](jpg|jpeg|png|webp)$';
    v_new constant text :=
        '/main(-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?[.](jpg|jpeg|png|webp)$';
begin

    select pg_get_constraintdef(oid)
    into strict v_definition
    from pg_constraint
    where conrelid = 'public.recipes'::regclass
      and conname = 'recipes_public_required_fields_check'
      and convalidated;

    if length(v_definition) -
       length(replace(v_definition, v_old, ''))
       <> length(v_old)
    then
        raise exception 'Unexpected publication constraint';
    end if;

    alter table public.recipes
    drop constraint recipes_public_required_fields_check;

    execute
        'alter table public.recipes add constraint ' ||
        'recipes_public_required_fields_check ' ||
        replace(v_definition, v_old, v_new);

end;
$constraint$;

-- ========================================================
-- TRANSACTIONAL FINALIZATION
-- ========================================================

create function public.finalize_recipe_image_upload(
    p_recipe_id uuid,
    p_reservation_id uuid,
    p_image_alt text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_user uuid := auth.uid();

    v_reservation
        cocihub_private.recipe_image_upload_reservations%rowtype;

    v_recipe public.recipes%rowtype;

    v_alt text := nullif(btrim(p_image_alt), '');

    v_metadata jsonb;

    v_owner text;

    v_expected_mime text;

    v_size numeric;
begin

    if v_user is null then
        raise exception 'Not authorized'
            using errcode = '42501';
    end if;

    if not exists (
        select 1
        from cocihub_private.recipe_image_workflow_control
        where singleton and enabled
    ) then
        raise exception 'Recipe image workflow disabled'
            using errcode = '55000';
    end if;

    if public.lock_recipe_for_edit(p_recipe_id)
        is not true
    then
        raise exception 'Not authorized'
            using errcode = '42501';
    end if;

    if v_alt is null
       or char_length(v_alt) not between 3 and 180
    then
        raise exception
            'Recipe image alt must contain between 3 and 180 characters'
            using errcode = '22023';
    end if;

    select *
    into strict v_recipe
    from public.recipes
    where id = p_recipe_id;

    select *
    into v_reservation
    from cocihub_private.recipe_image_upload_reservations
    where id = p_reservation_id
      and recipe_id = p_recipe_id
      and requested_by = v_user
    for update;

    if not found then
        raise exception 'Reservation not authorized'
            using errcode = '42501';
    end if;

    -- Safe retry after a successful but interrupted response.

    if v_reservation.state = 'finalized' then

        if v_recipe.image_path = v_reservation.image_path
           and v_recipe.image_alt is not distinct from v_alt
           and v_recipe.image_revision::numeric =
               v_reservation.expected_revision::numeric + 1
        then

            perform cocihub_private.assert_recipe_image_metadata(
                p_recipe_id, v_recipe.image_path
            );

            return public.get_my_recipe_image_snapshot(
                p_recipe_id
            );

        end if;

        raise exception 'Recipe image revision conflict'
            using errcode = 'PT409';

    end if;

    if v_reservation.state <> 'reserved'
       or v_reservation.expires_at <= clock_timestamp()
    then
        raise exception 'Recipe image reservation expired or inactive'
            using errcode = '55000';
    end if;

    if v_recipe.image_revision
        is distinct from v_reservation.expected_revision
    then
        raise exception 'Recipe image revision conflict'
            using errcode = 'PT409';
    end if;

    -- Read Storage metadata without changing storage.objects.

    select o.metadata, o.owner_id
    into v_metadata, v_owner
    from storage.objects o
    where o.bucket_id = 'recipe-images'
      and o.name = v_reservation.image_path;

    if not found then
        raise exception 'Recipe image metadata missing'
            using errcode = '22023';
    end if;

    if v_owner is distinct from v_user::text then
        raise exception 'Recipe image owner mismatch'
            using errcode = '42501';
    end if;

    v_expected_mime :=
        case v_reservation.extension
            when 'jpg' then 'image/jpeg'
            when 'jpeg' then 'image/jpeg'
            when 'png' then 'image/png'
            when 'webp' then 'image/webp'
        end;

    if v_metadata->>'mimetype'
        is distinct from v_expected_mime
    then
        raise exception 'Recipe image MIME mismatch'
            using errcode = '22023';
    end if;

    if jsonb_typeof(v_metadata->'size')
        is distinct from 'number'
    then
        raise exception 'Invalid recipe image size metadata'
            using errcode = '22023';
    end if;

    v_size := (v_metadata->>'size')::numeric;

    if v_size < 1
       or v_size > 5242880
       or v_size <> trunc(v_size)
    then
        raise exception 'Invalid recipe image size'
            using errcode = '22023';
    end if;

    -- Both changes belong to the same transaction.
    -- The reference guard checks the finalized reservation.

    update cocihub_private.recipe_image_upload_reservations
    set
        state = 'finalized',
        finished_at = clock_timestamp()
    where id = v_reservation.id;

    update public.recipes
    set
        image_path = v_reservation.image_path,
        image_alt = v_alt
    where id = p_recipe_id;

    return public.get_my_recipe_image_snapshot(
        p_recipe_id
    );

end;
$function$;

-- ========================================================
-- FUNCTION PERMISSIONS
-- ========================================================

alter function public.reserve_recipe_image_upload(uuid,text,text)
owner to postgres;

alter function public.can_upload_reserved_recipe_image(text)
owner to postgres;

alter function public.finalize_recipe_image_upload(uuid,uuid,text)
owner to postgres;

revoke all on function
    public.reserve_recipe_image_upload(uuid,text,text),
    public.can_upload_reserved_recipe_image(text),
    public.finalize_recipe_image_upload(uuid,uuid,text)
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker;

grant execute on function
    public.reserve_recipe_image_upload(uuid,text,text),
    public.can_upload_reserved_recipe_image(text),
    public.finalize_recipe_image_upload(uuid,uuid,text)
to authenticated;

-- The restrictive insert policy also applies to anon.
-- Its helper must return false rather than fail on EXECUTE.

grant execute on function
    public.can_upload_reserved_recipe_image(text)
to anon;

notify pgrst, 'reload schema';
