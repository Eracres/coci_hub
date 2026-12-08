import {
  handleRecipeCleanupWorkerRequest,
} from "@/lib/recipe-image-cleanup/worker-endpoint";

import {
  runRecipeImageCleanupWorker,
} from "@/lib/supabase/recipe-image-cleanup-worker";

/* =========================================================
   CociHub
   Audit 14.4.5B.4
   Protected main recipe image cleanup route
========================================================= */

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const maxDuration = 60;

/* =========================================================
   SECURITY CUTOVER

   Activation is forbidden until integrated acceptance
   and direct-deletion safeguards have been validated.
========================================================= */

// Integrated TEST cutover.
// Production activation requires a separate deployment decision.
const RECIPE_IMAGE_CLEANUP_CUTOVER_READY =
  process.env.NEXT_PUBLIC_SUPABASE_URL ===
    "https://vvceibaxtpljppibrwyk.supabase.co" ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ===
    "https://vvceibaxtpljppibrwyk.supabase.co/";

async function handle(request: Request) {

  return handleRecipeCleanupWorkerRequest(
    request,
    {
      cutoverReady:
        RECIPE_IMAGE_CLEANUP_CUTOVER_READY,

      enabled:
        process.env.COCIHUB_RECIPE_IMAGE_CLEANUP_ENABLED,

      secret:
        process.env.COCIHUB_RECIPE_IMAGE_CLEANUP_SECRET,

      async run() {

        return runRecipeImageCleanupWorker();

      },
    },
  );

}

export const POST = handle;

export const GET = handle;
export const HEAD = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
