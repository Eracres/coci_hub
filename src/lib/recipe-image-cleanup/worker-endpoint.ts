import {
  timingSafeEqual,
} from "node:crypto";

import type {
  RecipeImageCleanupResult,
} from "./processor";

/* =========================================================
   CociHub - Protected main recipe image cleanup worker endpoint
========================================================= */

type WorkerEndpointDependencies = {
  cutoverReady: boolean;
  enabled: string | undefined;
  secret: string | undefined;
  run(): Promise<RecipeImageCleanupResult>;
};

function jsonResponse(
  status: number,
  body: { status: string },
  extraHeaders: Record<string, string> = {},
): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function isAuthorized(
  authorization: string | null,
  secret: string,
): boolean {
  if (
    !authorization
    || authorization.length !== 71
  ) {
    return false;
  }

  const match = authorization.match(
    /^Bearer ([a-f0-9]{64})$/,
  );

  if (!match) {
    return false;
  }

  return timingSafeEqual(
    Buffer.from(match[1], "ascii"),
    Buffer.from(secret, "ascii"),
  );
}

export async function handleRecipeCleanupWorkerRequest(
  request: Request,
  dependencies: WorkerEndpointDependencies,
): Promise<Response> {

  // 1. Only POST may initiate processing.

  if (request.method !== "POST") {
    return jsonResponse(
      405,
      { status: "method_not_allowed" },
      { Allow: "POST" },
    );
  }

  // 2. Require explicit security cutover and activation.

  if (
    dependencies.cutoverReady !== true
    || dependencies.enabled !== "true"
  ) {
    return jsonResponse(
      404,
      { status: "disabled" },
    );
  }

  // 3. Require a dedicated 256-bit hexadecimal secret.

  const secret = dependencies.secret;

  if (
    !secret
    || secret.length !== 64
    || !/^[a-f0-9]{64}$/.test(secret)
  ) {
    return jsonResponse(
      503,
      { status: "unavailable" },
    );
  }

  // 4. Authorize before initializing technical clients.

  if (
    !isAuthorized(
      request.headers.get("authorization"),
      secret,
    )
  ) {
    return jsonResponse(
      401,
      { status: "unauthorized" },
      { "WWW-Authenticate": "Bearer" },
    );
  }

  // 5. Process exactly one task.
  // Never accept image paths or lease tokens from callers.

  try {
    const result = await dependencies.run();

    switch (result.status) {
      case "idle":
      case "busy":
      case "deferred":
      case "completed":
      case "failure_recorded":
        return jsonResponse(
          200,
          { status: result.status },
        );

      case "claim_unavailable":
      case "invalid_claim":
      case "lease_unavailable":
      case "permit_unavailable":
      case "state_unknown":
      default:
        return jsonResponse(
          503,
          { status: "unavailable" },
        );
    }

  } catch {
    // Never return raw errors, credentials,
    // paths, reservation tokens or user identifiers.

    return jsonResponse(
      503,
      { status: "unavailable" },
    );
  }
}
