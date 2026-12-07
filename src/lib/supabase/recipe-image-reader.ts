import "server-only";

import { randomUUID } from "node:crypto";

import {
  classifyRecipeImageResponse,
  type StorageAbsenceResult,
} from "@/lib/recipe-image-cleanup/connection-contract";

import {
  isVersionedRecipeCleanupPath,
} from "@/lib/recipe-image-cleanup/processor";

import {
  createClient,
  type Session,
} from "@supabase/supabase-js";

import {
  assertPublicSupabaseKey,
} from "@/lib/supabase/public-key";

import {
  isValidRecipeImagePath,
  isValidCommentImagePath,
} from "@/lib/recipes/recipe-image-delivery";


/* =========================================================
   CociHub
   AUD-143.6.2.2.E
   Dedicated server-side recipe image reader
========================================================= */

const READER_ROLE = "cocihub_image_reader";

const REFRESH_MARGIN_SECONDS = 90;

let cachedSession: Session | undefined;

let pendingSession:
  Promise<Session> | undefined;

let retryAfter = 0;


/* =========================================================
   PRIVATE CONFIGURATION
========================================================= */

function getConfiguration() {

  const url = process.env
    .NEXT_PUBLIC_SUPABASE_URL;

  const key = process.env
    .NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const email = process.env
    .COCIHUB_IMAGE_READER_EMAIL;

  const encodedPassword = process.env
    .COCIHUB_IMAGE_READER_PASSWORD_B64;

  const userId = process.env
    .COCIHUB_IMAGE_READER_USER_ID;

  assertPublicSupabaseKey(key);

  if (
    !url ||
    !email ||
    !encodedPassword ||
    !userId ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(userId)
  ) {
    throw new Error(
      "Image reader configuration unavailable."
    );
  }

  const parsedUrl = new URL(url);

  if (
    parsedUrl.protocol !== "https:" ||
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash ||
    parsedUrl.pathname !== "/"
  ) {
    throw new Error(
      "Invalid image reader configuration."
    );
  }

  const decoded = Buffer.from(
    encodedPassword,
    "base64"
  );

  if (
    decoded.length === 0 ||
    decoded.toString("base64") !== encodedPassword
  ) {
    throw new Error(
      "Invalid image reader credentials."
    );
  }

  return {
    url,
    key,
    email,
    password: decoded.toString("utf8"),
    userId,
  };

}


/* =========================================================
   NETWORK PROTECTION
========================================================= */

const privateFetch: typeof fetch = (input, init) => {

  const timeout = AbortSignal.timeout(10_000);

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
   VALIDATE TRUSTED AUTH SESSION

   Tokens originate exclusively from Supabase Auth.
   Never accept a token supplied by an application user.
========================================================= */

function isValidSession(
  session: Session | undefined,
  expectedUserId: string,
): session is Session {

  if (!session?.access_token) {
    return false;
  }

  try {

    const parts = session.access_token.split(".");

    if (parts.length !== 3) {
      return false;
    }

    const claims = JSON.parse(
      Buffer.from(
        parts[1],
        "base64url"
      ).toString("utf8")
    );

    return (
      session.user.id === expectedUserId &&
      claims.sub === expectedUserId &&
      claims.role === READER_ROLE &&
      Number.isSafeInteger(claims.exp) &&
      claims.exp >
        Math.floor(Date.now() / 1000)
        + REFRESH_MARGIN_SECONDS
    );

  } catch {

    return false;

  }

}


/* =========================================================
   AUTHENTICATE OR RENEW TECHNICAL SESSION
========================================================= */

async function acquireSession(): Promise<Session> {

  const config = getConfiguration();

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

  const previous = cachedSession;

  cachedSession = undefined;

  const result = previous?.refresh_token

    ? await authClient.auth.refreshSession({
        refresh_token: previous.refresh_token,
      })

    : await authClient.auth.signInWithPassword({
        email: config.email,
        password: config.password,
      });

  if (
    result.error ||
    !isValidSession(
      result.data.session ?? undefined,
      config.userId,
    )
  ) {

    throw new Error(
      "Image reader authentication failed."
    );

  }

  cachedSession = result.data.session!;

  return cachedSession;

}


/* =========================================================
   REUSE SESSION AND COALESCE CONCURRENT AUTH REQUESTS
========================================================= */

async function getReaderSession(): Promise<Session> {

  const config = getConfiguration();

  if (
    isValidSession(
      cachedSession,
      config.userId,
    )
  ) {
    return cachedSession;
  }

  if (Date.now() < retryAfter) {
    throw new Error(
      "Image reader temporarily unavailable."
    );
  }

  pendingSession ??= acquireSession()

    .catch(() => {

      cachedSession = undefined;

      retryAfter = Date.now() + 10_000;

      throw new Error(
        "Image reader authentication failed."
      );

    })

    .finally(() => {

      pendingSession = undefined;

    });

  return pendingSession;

}


/* =========================================================
   DOWNLOAD USING DEDICATED SERVER IDENTITY
========================================================= */

export async function downloadRecipeImage(
  path: string,
): Promise<Blob> {

  if (!isValidRecipeImagePath(path)) {
    throw new Error("Invalid recipe image path.");
  }

  return downloadImageFromBucket(
    "recipe-images",
    path,
  );

}

export async function downloadCommentImage(
  path: string,
): Promise<Blob> {

  if (!isValidCommentImagePath(path)) {
    throw new Error("Invalid comment image path.");
  }

  return downloadImageFromBucket(
    "recipe-comment-images",
    path,
  );

}

async function downloadImageFromBucket(
  bucket: "recipe-images" | "recipe-comment-images",
  path: string,
): Promise<Blob> {

  const config = getConfiguration();

  const session = await getReaderSession();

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

  const { data, error } = await client.storage

    .from(bucket)

    .download(

      path,

      {
        cacheNonce: randomUUID(),
      },

      {
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },

    );

  if (error || !data) {

    throw new Error(
      "Recipe image download failed."
    );

  }

  return data;

}


/* =========================================================
   AUDIT 14.4.5B.3
   Independent Storage absence verification

   Preserve the existing reader identity and session cache.
   This function must remain server-only.
========================================================= */

export async function verifyRecipeImageAbsence(
  path: string,
): Promise<StorageAbsenceResult> {

  if (
    !isVersionedRecipeCleanupPath(
      path,
      path.split("/")[1],
    )
  ) {

    return "unknown";

  }

  try {

    const config =
      getConfiguration();

    const session =
      await getReaderSession();

    const encodedPath =
      path
        .split("/")
        .map(encodeURIComponent)
        .join("/");

    const url = new URL(
      `/storage/v1/object/authenticated/recipe-images/${encodedPath}`,
      config.url,
    );

    url.searchParams.set(
      "cacheNonce",
      randomUUID(),
    );

    const response =
      await privateFetch(
        url,
        {
          method: "GET",

          headers: {
            apikey: config.key,

            Authorization:
              `Bearer ${session.access_token}`,

            "Cache-Control": "no-cache",
          },

          cache: "no-store",

          redirect: "error",
        },
      );

    return classifyRecipeImageResponse(
      response,
    );

  } catch {

    return "unknown";

  }

}
