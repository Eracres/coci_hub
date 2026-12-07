/* =========================================================
   CociHub
   Audit 14.4.5B.3
   Recipe image cleanup connection contracts
========================================================= */

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const WORKER_ROLE =
  "cocihub_recipe_cleanup_worker";

const MINIMUM_SESSION_SECONDS = 360;

export type StorageAbsenceResult =
  | "absent"
  | "present"
  | "unknown";

type TechnicalSession = {
  access_token: string;
  user: {
    id: string;
  };
};

/* =========================================================
   VALIDATE A SESSION RETURNED BY SUPABASE AUTH

   This checks the expected identity and claims.
   Supabase remains responsible for JWT signature validation.
========================================================= */

export function isValidRecipeCleanupSession(
  session: TechnicalSession | null | undefined,
  expectedUserId: string,
  now = Date.now(),
): boolean {

  if (
    !session ||
    !UUID.test(expectedUserId) ||
    session.user?.id !== expectedUserId ||
    typeof session.access_token !== "string"
  ) {
    return false;
  }

  try {

    const parts =
      session.access_token.split(".");

    if (
      parts.length !== 3 ||
      parts.some(
        (part) => !/^[A-Za-z0-9_-]+$/.test(part),
      )
    ) {
      return false;
    }

    const claims = JSON.parse(
      Buffer.from(
        parts[1],
        "base64url",
      ).toString("utf8"),
    );

    return (
      claims.sub === expectedUserId &&

      claims.role === WORKER_ROLE &&

      typeof claims.session_id === "string" &&
      UUID.test(claims.session_id) &&

      Number.isSafeInteger(claims.exp) &&

      claims.exp >
        Math.floor(now / 1000) +
          MINIMUM_SESSION_SECONDS
    );

  } catch {

    return false;

  }

}

/* =========================================================
   CLASSIFY AUTHENTICATED STORAGE RESPONSE

   HTTP 400 alone is not evidence of absence.
   HTTP 404 alone is not evidence of absence.
   Authorization and network failures remain uncertain.
========================================================= */

export async function classifyRecipeImageResponse(
  response: Response,
): Promise<StorageAbsenceResult> {

  try {

    if (response.redirected) {

      await response.body?.cancel();

      return "unknown";

    }

    if (response.ok) {

      await response.body?.cancel();

      return "present";

    }

    if (
      response.status !== 400 &&
      response.status !== 404
    ) {

      await response.body?.cancel();

      return "unknown";

    }

    const body: unknown =
      await response.json();

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return "unknown";
    }

    const result =
      body as Record<string, unknown>;

    const expectedCode =
      result.statusCode === "404" ||
      result.statusCode === 404;

    const expectedError =
      result.error === "not_found" ||
      result.error === "Not Found";

    const expectedMessage =
      result.message === "Object not found";

    if (
      expectedCode &&
      expectedError &&
      expectedMessage
    ) {
      return "absent";
    }

    return "unknown";

  } catch {

    return "unknown";

  }

}
