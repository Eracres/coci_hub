import {
  handleCommentCleanupWorkerRequest,
} from "@/lib/comment-cleanup/worker-endpoint";

import {
  createCommentCleanupDependencies,
} from "@/lib/comment-cleanup/repository";

import {
  processNextCommentImageCleanup,
} from "@/lib/comment-cleanup/processor";

/* =========================================================
   ROUTE CONFIGURATION
========================================================= */

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const maxDuration = 60;

/* =========================================================
   SECURITY CUTOVER

   Never release before Storage permissions, reconciliation,
   direct-deletion protections and integrated tests pass.
========================================================= */

const COMMENT_CLEANUP_CUTOVER_READY = false;

async function handle(request: Request) {
  return handleCommentCleanupWorkerRequest(
    request,
    {
      cutoverReady: COMMENT_CLEANUP_CUTOVER_READY,

      enabled:
        process.env.COCIHUB_COMMENT_CLEANUP_ENABLED,

      secret:
        process.env.COCIHUB_COMMENT_CLEANUP_SECRET,

      async run() {
        const dependencies =
          await createCommentCleanupDependencies();

        return processNextCommentImageCleanup(
          dependencies,
        );
      },
    },
  );
}

export const POST = handle;

// Explicit controlled rejection of non-POST methods.

export const GET = handle;
export const HEAD = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
