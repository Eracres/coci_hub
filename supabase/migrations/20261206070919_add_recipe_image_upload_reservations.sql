-- Audit 14: Private main recipe image reservation foundation.
-- No public upload API or Storage policy activation.

-- ========================================================
-- PRIVATE RESERVATION REGISTRY
-- ========================================================

create table cocihub_private.recipe_image_upload_reservations (

    id uuid primary key,

    recipe_id uuid not null,

    requested_by uuid not null,

    expected_revision bigint not null,

    extension text not null,

    image_path text not null unique,

    state text not null default 'reserved',

    created_at timestamptz not null,

    expires_at timestamptz not null,

    finished_at timestamptz,

    constraint recipe_image_reservation_revision_check
        check (expected_revision >= 0),

    constraint recipe_image_reservation_extension_check
        check (
            extension in ('jpg', 'jpeg', 'png', 'webp')
        ),

    constraint recipe_image_reservation_path_check
        check (
            image_path =
                'recipes/' ||
                recipe_id::text ||
                '/main-' ||
                id::text ||
                '.' ||
                extension
        ),

    constraint recipe_image_reservation_expiry_check
        check (
            expires_at =
                created_at + interval '20 minutes'
        ),

    constraint recipe_image_reservation_state_check
        check (
            state in (
                'reserved',
                'finalized',
                'cancelled'
            )
        ),

    constraint recipe_image_reservation_finished_check
        check (
            (
                state = 'reserved'
                and finished_at is null
            )
            or (
                state in ('finalized', 'cancelled')
                and finished_at is not null
                and finished_at >= created_at
            )
        )

);

-- Deliberately retain recipe and user identifiers
-- without cascading foreign keys.
-- Reservation history must remain available for
-- future orphan reconciliation after recipe deletion.

alter table cocihub_private.recipe_image_upload_reservations
owner to postgres;

alter table cocihub_private.recipe_image_upload_reservations
enable row level security;

revoke all on table
    cocihub_private.recipe_image_upload_reservations
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker;

-- Supports active reservation counting and future expiry scans.

create index recipe_image_reservations_active_idx
on cocihub_private.recipe_image_upload_reservations (
    recipe_id,
    expires_at
)
where state = 'reserved';

create index recipe_image_reservations_expiry_idx
on cocihub_private.recipe_image_upload_reservations (
    expires_at,
    id
)
where state = 'reserved';

-- ========================================================
-- PRIVATE RESERVATION FUNCTION
-- ========================================================

create function cocihub_private.reserve_recipe_image_upload(
    p_recipe_id uuid,
    p_expected_revision text,
    p_extension text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare

    v_user_id uuid := auth.uid();

    v_revision bigint;

    v_active_count bigint;

    v_now timestamptz;

    v_id uuid;

    v_path text;

begin

    -- Authorization and serialization are provided
    -- by the existing recipe row lock.

    if v_user_id is null
       or p_recipe_id is null
       or public.lock_recipe_for_edit(p_recipe_id)
            is not true
    then
        raise exception 'Not authorized'
            using errcode = '42501';
    end if;

    -- Validate inputs without converting untrusted
    -- revision strings into PostgreSQL bigint values.

    if p_expected_revision is null
       or p_expected_revision !~ '^(0|[1-9][0-9]{0,18})$'
    then
        raise exception 'Invalid image revision'
            using errcode = '22023';
    end if;

    if p_extension is null
       or p_extension not in (
           'jpg', 'jpeg', 'png', 'webp'
       )
    then
        raise exception 'Invalid recipe image extension'
            using errcode = '22023';
    end if;

    -- Check the current revision while holding the lock.

    select r.image_revision
    into v_revision
    from public.recipes r
    where r.id = p_recipe_id;

    if not found then
        raise exception 'Recipe not found'
            using errcode = 'P0002';
    end if;

    if v_revision::text
        is distinct from p_expected_revision
    then
        raise exception 'Recipe image revision conflict'
            using errcode = 'PT409';
    end if;

    -- The expiration clock starts after lock acquisition.

    v_now := clock_timestamp();

    select count(*)
    into v_active_count
    from cocihub_private.recipe_image_upload_reservations r
    where r.recipe_id = p_recipe_id
      and r.state = 'reserved'
      and r.expires_at > v_now;

    -- The limit is shared by all editors of this recipe.

    if v_active_count >= 3 then
        raise exception 'Too many active recipe image reservations'
            using errcode = 'PT429';
    end if;

    v_id := gen_random_uuid();

    v_path :=
        'recipes/' ||
        p_recipe_id::text ||
        '/main-' ||
        v_id::text ||
        '.' ||
        p_extension;

    insert into
        cocihub_private.recipe_image_upload_reservations (
            id,
            recipe_id,
            requested_by,
            expected_revision,
            extension,
            image_path,
            state,
            created_at,
            expires_at
        )
    values (
        v_id,
        p_recipe_id,
        v_user_id,
        v_revision,
        p_extension,
        v_path,
        'reserved',
        v_now,
        v_now + interval '20 minutes'
    );

    return jsonb_build_object(
        'reservationId', v_id,
        'recipeId', p_recipe_id,
        'imagePath', v_path,
        'expectedRevision', v_revision::text,
        'expiresAt', v_now + interval '20 minutes'
    );

end;
$$;

alter function cocihub_private.reserve_recipe_image_upload(
    uuid,text,text
)
owner to postgres;

revoke all on function
    cocihub_private.reserve_recipe_image_upload(uuid,text,text)
from public, anon, authenticated, service_role,
    supabase_auth_admin,
    cocihub_image_reader,
    cocihub_cleanup_worker;

-- Public execution is intentionally not granted.
-- A later migration will expose a controlled RPC
-- together with the required Storage protections.
