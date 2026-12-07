-- Audit 14.4.5B.1
-- Restricted main recipe image cleanup worker RPC.
-- No worker activation or automatic scheduling.

-- ========================================================
-- 01. PRIVATE ACTIVE EXECUTION REGISTRY
-- ========================================================

create table cocihub_recipe_cleanup_auth.active_run (

    singleton boolean primary key
        default true
        check (singleton),

    image_path text not null,

    claim_token uuid not null,

    user_id uuid not null,

    session_id uuid not null,

    lease_until timestamptz not null,

    created_at timestamptz not null
        default clock_timestamp(),

    constraint main_cleanup_run_path_check
        check (
            cocihub_private.recipe_image_cleanup_recipe_id(
                image_path
            ) is not null

            and split_part(image_path, '/', 3)
                like 'main-%'
        ),

    constraint main_cleanup_run_lease_check
        check (lease_until > created_at)

);

alter table cocihub_recipe_cleanup_auth.active_run
owner to postgres;

alter table cocihub_recipe_cleanup_auth.active_run
enable row level security;

revoke all on table
    cocihub_recipe_cleanup_auth.active_run
from public, anon, authenticated, service_role,
    supabase_auth_admin, cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

-- ========================================================
-- 02. VALIDATE TECHNICAL IDENTITY AND SESSION
-- ========================================================

create function
cocihub_recipe_cleanup_auth.require_worker_session()
returns uuid
language plpgsql
volatile
set search_path = ''
as $function$
declare

    v_user uuid := auth.uid();

    v_session_text text :=
        auth.jwt()->>'session_id';

    v_session uuid;

begin

    if v_user is null

       or (auth.jwt()->>'role') is distinct from
           'cocihub_recipe_cleanup_worker'

       or v_session_text is null

       or v_session_text !~
           '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'

    then

        raise exception 'Invalid cleanup worker identity'
            using errcode = '42501';

    end if;

    v_session := v_session_text::uuid;

    perform 1

    from cocihub_recipe_cleanup_auth.worker_identity i

    where i.singleton
      and i.enabled
      and i.user_id = v_user

    for share;

    if not found then

        raise exception 'Cleanup worker disabled'
            using errcode = '42501';

    end if;

    if not exists (
        select 1
        from auth.sessions s
        where s.id = v_session
          and s.user_id = v_user
    ) then

        raise exception 'Cleanup worker session unavailable'
            using errcode = '42501';

    end if;

    return v_session;

end;
$function$;

alter function
    cocihub_recipe_cleanup_auth.require_worker_session()
owner to postgres;

revoke all on function
    cocihub_recipe_cleanup_auth.require_worker_session()
from public, anon, authenticated, service_role,
    supabase_auth_admin, cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

-- ========================================================
-- 03. CLAIM ONE SERVER-SELECTED TASK
-- ========================================================

create function public.claim_next_recipe_image_cleanup()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare

    v_session uuid;

    v_path text;

    v_claim jsonb;

    v_token uuid;

    v_lease timestamptz;

    v_storage_required boolean;

    v_permit_expires timestamptz;

begin

    v_session :=
        cocihub_recipe_cleanup_auth.require_worker_session();

    -- Serialize dispatcher operations without keeping
    -- a database connection open during Storage requests.

    if not pg_try_advisory_xact_lock(
        hashtextextended(
            'cocihub:main-image-cleanup:dispatch',
            0
        )
    ) then

        return jsonb_build_object(
            'status', 'busy'
        );

    end if;

    -- Remove expired authorization only.
    -- Never revoke a different active execution.

    delete from
        cocihub_recipe_cleanup_auth.storage_permit
    where expires_at <= clock_timestamp();

    delete from
        cocihub_recipe_cleanup_auth.active_run
    where lease_until <= clock_timestamp();

    if exists (
        select 1
        from cocihub_recipe_cleanup_auth.active_run
    ) or exists (
        select 1
        from cocihub_recipe_cleanup_auth.storage_permit
    ) or exists (
        select 1
        from cocihub_private.recipe_image_cleanup_queue
        where status = 'processing'
          and lease_until > clock_timestamp()
    ) then

        return jsonb_build_object(
            'status', 'busy'
        );

    end if;

    -- Select one canonical versioned path.
    -- Legacy reusable paths are intentionally excluded.

    select q.image_path

    into v_path

    from cocihub_private.recipe_image_cleanup_queue q

    where split_part(q.image_path, '/', 3)
        like 'main-%'

      and cocihub_private.recipe_image_cleanup_recipe_id(
          q.image_path
      ) = q.recipe_id

      and (
          (
              q.status = 'pending'
              and q.not_before <= clock_timestamp()
              and q.attempt_count < 5
          )

          or (
              q.status = 'processing'
              and q.lease_until <= clock_timestamp()
          )

          or (
              q.status = 'completed'
              and exists (
                  select 1
                  from storage.objects o
                  where o.bucket_id = 'recipe-images'
                    and o.name = q.image_path
              )
          )
      )

      and cocihub_private.is_recipe_image_orphan_candidate(
          q.image_path
      )

    order by

        case q.status
            when 'processing' then 0
            when 'completed' then 1
            else 2
        end,

        q.not_before,

        q.image_path

    limit 1;

    if not found then

        return jsonb_build_object(
            'status', 'idle'
        );

    end if;

    -- Reuse the validated path-level claim mechanism.

    v_claim :=
        cocihub_private.claim_recipe_image_cleanup(
            v_path
        );

    if v_claim is null then

        return jsonb_build_object(
            'status', 'deferred'
        );

    end if;

    v_token :=
        (v_claim->>'token')::uuid;

    v_lease :=
        (v_claim->>'leaseUntil')::timestamptz;

    if v_token is null
       or v_lease is null
       or (v_claim->>'imagePath')
           is distinct from v_path
       or v_lease <=
           clock_timestamp() + interval '60 seconds'
    then

        raise exception 'Invalid cleanup claim';

    end if;

    -- Issue an object-specific permit.
    -- False means Storage metadata is already absent.

    v_storage_required :=
        cocihub_recipe_cleanup_auth.authorize_recipe_image_cleanup(
            v_path,
            v_token,
            v_session
        );

    if v_storage_required then

        select expires_at

        into strict v_permit_expires

        from cocihub_recipe_cleanup_auth.storage_permit

        where image_path = v_path
          and claim_token = v_token
          and session_id = v_session
          and user_id = auth.uid();

    end if;

    insert into
        cocihub_recipe_cleanup_auth.active_run (
            image_path,
            claim_token,
            user_id,
            session_id,
            lease_until
        )

    values (
        v_path,
        v_token,
        auth.uid(),
        v_session,
        v_lease
    );

    return v_claim || jsonb_build_object(
        'status', 'claimed',
        'storageRequired', v_storage_required,
        'permitExpiresAt', v_permit_expires
    );

end;
$function$;

-- ========================================================
-- 04. COMPLETE ONLY THE SESSION-BOUND RUN
-- ========================================================

create function public.finish_recipe_image_cleanup_run(
    p_token uuid,
    p_error text
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare

    v_session uuid;

    v_run
        cocihub_recipe_cleanup_auth.active_run%rowtype;

    v_result text;

begin

    v_session :=
        cocihub_recipe_cleanup_auth.require_worker_session();

    if p_token is null then

        raise exception 'Invalid cleanup token'
            using errcode = '42501';

    end if;

    perform pg_advisory_xact_lock(
        hashtextextended(
            'cocihub:main-image-cleanup:dispatch',
            0
        )
    );

    select *

    into v_run

    from cocihub_recipe_cleanup_auth.active_run

    where singleton
      and claim_token = p_token
      and session_id = v_session
      and user_id = auth.uid()
      and lease_until > clock_timestamp()

    for update;

    if not found then

        raise exception 'Cleanup run not authorized'
            using errcode = '42501';

    end if;

    -- Keep all existing lease, orphan, metadata
    -- and retry validations in the private function.

    v_result :=
        cocihub_private.finish_recipe_image_cleanup(
            v_run.image_path,
            v_run.claim_token,
            p_error
        );

    delete from
        cocihub_recipe_cleanup_auth.storage_permit

    where image_path = v_run.image_path
      and claim_token = v_run.claim_token
      and session_id = v_run.session_id
      and user_id = v_run.user_id;

    delete from
        cocihub_recipe_cleanup_auth.active_run

    where singleton
      and claim_token = v_run.claim_token
      and session_id = v_run.session_id
      and user_id = v_run.user_id;

    return v_result;

end;
$function$;

-- ========================================================
-- 05. MINIMUM RPC EXECUTION PRIVILEGES
-- ========================================================

alter function
    public.claim_next_recipe_image_cleanup()
owner to postgres;

alter function
    public.finish_recipe_image_cleanup_run(uuid,text)
owner to postgres;

revoke all on function
    public.claim_next_recipe_image_cleanup(),
    public.finish_recipe_image_cleanup_run(uuid,text)
from public, anon, authenticated, service_role,
    supabase_auth_admin, cocihub_image_reader,
    cocihub_cleanup_worker,
    cocihub_recipe_cleanup_worker;

grant execute on function
    public.claim_next_recipe_image_cleanup(),
    public.finish_recipe_image_cleanup_run(uuid,text)
to cocihub_recipe_cleanup_worker;

notify pgrst, 'reload schema';

-- No Storage policy changes.
-- No direct worker access to private tables.
-- No activation, scheduling or physical deletion.
