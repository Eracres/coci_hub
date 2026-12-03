import "server-only";

import {
  createClient,
} from "@supabase/supabase-js";

import {
  assertPublicSupabaseKey,
} from "@/lib/supabase/public-key";

/* =========================================================
   Dedicated community image cleanup identity
   Never use service_role or the image reader identity.
========================================================= */

const WORKER_ROLE = "cocihub_cleanup_worker";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const privateFetch: typeof fetch = (input, init) => {
  const timeout = AbortSignal.timeout(10_000);

  return fetch(input, {
    ...init,
    cache: "no-store",
    redirect: "error",
    signal: init?.signal
      ? AbortSignal.any([init.signal, timeout])
      : timeout,
  });
};

export async function createCommentCleanupWorkerClient() {
  // Remain disabled until the security cutover
  // and integrated Storage tests are complete.
  if (
    process.env.COCIHUB_COMMENT_CLEANUP_ENABLED !== "true"
  ) {
    throw new Error("Comment cleanup worker is disabled.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const email =
    process.env.COCIHUB_CLEANUP_WORKER_EMAIL;

  const encodedPassword =
    process.env.COCIHUB_CLEANUP_WORKER_PASSWORD_B64;

  const userId =
    process.env.COCIHUB_CLEANUP_WORKER_USER_ID;

  if (
    !url
    || !key
    || !email
    || !encodedPassword
    || !userId
    || !UUID.test(userId)
  ) {
    throw new Error("Cleanup worker configuration unavailable.");
  }

  assertPublicSupabaseKey(key);

  const parsed = new URL(url);

  if (
    parsed.protocol !== "https:"
    || parsed.username
    || parsed.password
    || parsed.search
    || parsed.hash
    || parsed.pathname !== "/"
  ) {
    throw new Error("Invalid cleanup worker configuration.");
  }

  const decoded = Buffer.from(
    encodedPassword,
    "base64",
  );

  if (
    decoded.length === 0
    || decoded.toString("base64") !== encodedPassword
  ) {
    throw new Error("Invalid cleanup worker credentials.");
  }

  const authClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: privateFetch,
    },
  });

  const { data, error } =
    await authClient.auth.signInWithPassword({
      email,
      password: decoded.toString("utf8"),
    });

  const session = data.session;

  if (
    error
    || !session
    || session.user.id !== userId
  ) {
    throw new Error("Cleanup worker authentication failed.");
  }

  // Validate identity and claims of the session returned
  // by Supabase Auth. This is not JWT signature verification.
  // Supabase validates signatures when receiving the token.
  try {
    const parts = session.access_token.split(".");

    if (parts.length !== 3) {
      throw new Error("Invalid token");
    }

    const claims = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8"),
    );

    if (
      claims.sub !== userId
      || claims.role !== WORKER_ROLE
      || !Number.isSafeInteger(claims.exp)
      || claims.exp <= Math.floor(Date.now() / 1000) + 360
    ) {
      throw new Error("Invalid worker claims");
    }
  } catch {
    throw new Error("Cleanup worker session rejected.");
  }

  return createClient(url, key, {
    accessToken: async () => session.access_token,
    global: {
      fetch: privateFetch,
    },
  });
}
