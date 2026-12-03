import "server-only";

import {
  createCommentCleanupWorkerClient,
} from "@/lib/supabase/comment-cleanup-worker";

import {
  isCleanupTask,
  type CleanupTask,
  type CleanupRepository,
  type CleanupStorage,
} from "@/lib/comment-cleanup/processor";

/* =========================================================
   RPC repository and restricted Storage adapter
========================================================= */

const BUCKET = "recipe-comment-images";

function taskParameters(task: CleanupTask) {
  if (!isCleanupTask(task)) {
    throw new Error("Invalid cleanup task.");
  }

  return {
    p_path: task.path,
    p_lease_token: task.lease_token,
  };
}

export async function createCommentCleanupDependencies():
Promise<{
  repository: CleanupRepository;
  storage: CleanupStorage;
}> {
  const client =
    await createCommentCleanupWorkerClient();

  const repository: CleanupRepository = {
    async claim() {
      const { data, error } = await client.rpc(
        "worker_claim_comment_image_cleanup",
      );

      if (error) {
        throw new Error("Cleanup claim unavailable.");
      }

      return data;
    },

    async authorize(task) {
      const { data, error } = await client.rpc(
        "worker_authorize_comment_image_cleanup",
        taskParameters(task),
      );

      if (error || typeof data !== "boolean") {
        throw new Error("Cleanup authorization unavailable.");
      }

      return data;
    },

    async complete(task) {
      const { error } = await client.rpc(
        "worker_complete_comment_image_cleanup",
        taskParameters(task),
      );

      if (error) {
        throw new Error("Cleanup completion unavailable.");
      }
    },

    async fail(task, code, retryable) {
      const { data, error } = await client.rpc(
        "worker_fail_comment_image_cleanup",
        {
          ...taskParameters(task),
          p_error_code: code,
          p_retryable: retryable,
        },
      );

      if (
        error
        || (data !== "pending" && data !== "failed")
      ) {
        throw new Error("Cleanup failure registration unavailable.");
      }

      return data;
    },
  };

  const storage: CleanupStorage = {
    async remove(task) {
      if (!isCleanupTask(task)) {
        throw new Error("Invalid cleanup Storage path.");
      }

      const { data, error } = await client.storage
        .from(BUCKET)
        .remove([task.path]);

      if (error || !Array.isArray(data)) {
        throw new Error("Cleanup Storage result uncertain.");
      }

      if (data.length === 0) {
        // An empty response is not proof of physical
        // deletion. Completion must independently
        // verify absence of the metadata row.
        return "empty";
      }

      if (
        data.length !== 1
        || data[0].name !== task.path
      ) {
        throw new Error("Unexpected cleanup Storage result.");
      }

      return "removed";
    },
  };

  return {
    repository,
    storage,
  };
}
