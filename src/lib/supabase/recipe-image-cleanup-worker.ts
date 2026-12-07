import "server-only";

import {
  createClient,
} from "@supabase/supabase-js";

import {
  assertPublicSupabaseKey,
} from "@/lib/supabase/public-key";

import {
  verifyRecipeImageAbsence,
} from "@/lib/supabase/recipe-image-reader";

import {
  isVersionedRecipeCleanupPath,
  processNextRecipeImageCleanup,
  type RecipeImageCleanupResult,
} from "@/lib/recipe-image-cleanup/processor";

import {
  isValidRecipeCleanupSession,
} from "@/lib/recipe-image-cleanup/connection-contract";

/* =========================================================
   CociHub
   Audit 14.4.5B.3
   Dedicated main recipe image cleanup connection
========================================================= */

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const BUCKET = "recipe-images";

const TIMEOUT_MS = 10_000;

/* =========================================================
   PRIVATE CONFIGURATION
========================================================= */

function getConfiguration() {

  if (
    process.env.COCIHUB_RECIPE_IMAGE_CLEANUP_ENABLED
      !== "true"
  ) {

    throw new Error(
      "Recipe image cleanup is disabled.",
    );

  }

  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const email =
    process.env.COCIHUB_RECIPE_CLEANUP_WORKER_EMAIL;

  const encodedPassword =
    process.env.COCIHUB_RECIPE_CLEANUP_WORKER_PASSWORD_B64;

  const userId =
    process.env.COCIHUB_RECIPE_CLEANUP_WORKER_USER_ID;

  const readerId =
    process.env.COCIHUB_IMAGE_READER_USER_ID;

  const commentWorkerId =
    process.env.COCIHUB_CLEANUP_WORKER_USER_ID;

  assertPublicSupabaseKey(key);

  if (
    !url ||
    !email ||
    !encodedPassword ||
    !userId ||
    !UUID.test(userId) ||

    !readerId ||
    !UUID.test(readerId) ||

    userId === readerId ||
    userId === commentWorkerId
  ) {

    throw new Error(
      "Recipe cleanup configuration unavailable.",
    );

  }

  const parsed = new URL(url);

  if (
    parsed.protocol !== "https:" ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    parsed.pathname !== "/"
  ) {

    throw new Error(
      "Invalid recipe cleanup configuration.",
    );

  }

  const decoded = Buffer.from(
    encodedPassword,
    "base64",
  );

  if (
    decoded.length === 0 ||
    decoded.toString("base64") !== encodedPassword
  ) {

    throw new Error(
      "Invalid recipe cleanup credentials.",
    );

  }

  return {
    url,
    key,
    email,
    userId,
    password: decoded.toString("utf8"),
  };

}

/* =========================================================
   NETWORK PROTECTION
========================================================= */

const privateFetch: typeof fetch = (
  input,
  init,
) => {

  const timeout =
    AbortSignal.timeout(TIMEOUT_MS);

  return fetch(input, {

    ...init,

    cache: "no-store",

    redirect: "error",

    signal: init?.signal
      ? AbortSignal.any([
          init.signal,
          timeout,
        ])
      : timeout,

  });

};

/* =========================================================
   PROCESS ONE TASK USING ONE TECHNICAL SESSION
========================================================= */

export async function runRecipeImageCleanupWorker():
  Promise<RecipeImageCleanupResult> {

  const config =
    getConfiguration();

  const authClient = createClient(
    config.url,
    config.key,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },

      global: {
        fetch: privateFetch,
      },
    },
  );

  try {

    const { data, error } =
      await authClient.auth.signInWithPassword({
        email: config.email,
        password: config.password,
      });

    const session = data.session;

    if (
      error ||
      !session ||
      !isValidRecipeCleanupSession(
        session,
        config.userId,
      )
    ) {

      throw new Error(
        "Recipe cleanup authentication failed.",
      );

    }

    // Keep the same JWT and session for every operation.
    // No automatic refresh during an active claim.

    const client = createClient(
      config.url,
      config.key,
      {
        accessToken: async () =>
          session.access_token,

        global: {
          fetch: privateFetch,
        },
      },
    );

    return await processNextRecipeImageCleanup({

      repository: {

        async claim() {

          const { data, error } =
            await client.rpc(
              "claim_next_recipe_image_cleanup",
            );

          if (error) {

            throw new Error(
              "Recipe cleanup claim unavailable.",
            );

          }

          return data;

        },

        async finish(token, errorCode) {

          if (!UUID.test(token)) {

            throw new Error(
              "Invalid cleanup token.",
            );

          }

          const { data, error } =
            await client.rpc(
              "finish_recipe_image_cleanup_run",
              {
                p_token: token,
                p_error: errorCode,
              },
            );

          if (error) {

            throw new Error(
              "Recipe cleanup finalization unavailable.",
            );

          }

          return data;

        },

      },

      storage: {

        async remove(path) {

          if (
            !isVersionedRecipeCleanupPath(
              path,
              path.split("/")[1],
            )
          ) {

            throw new Error(
              "Invalid recipe cleanup path.",
            );

          }

          // Delete exactly one server-issued path.
          // Storage RLS checks the short-lived permit.

          const { data, error } =
            await client.storage
              .from(BUCKET)
              .remove([path]);

          if (error) {

            throw new Error(
              "Recipe cleanup Storage error.",
            );

          }

          return data;

        },

        async verifyAbsence(path) {

          // Independent reader identity.
          // Never interpret worker RLS denial as absence.

          return verifyRecipeImageAbsence(path);

        },

      },

    });

  } finally {

    // Close only this technical Auth session.
    // A logout failure must not overwrite an already
    // committed cleanup outcome.

    try {

      const { error } =
        await authClient.auth.signOut({
          scope: "local",
        });

      if (error) {

        console.warn(
          "[CociHub] Recipe cleanup session closure unavailable.",
        );

      }

    } catch {

      console.warn(
        "[CociHub] Recipe cleanup session closure unavailable.",
      );

    }

  }

}
