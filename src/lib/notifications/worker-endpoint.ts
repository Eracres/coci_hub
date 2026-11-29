import {
  timingSafeEqual,
} from "node:crypto";

import type {
  ProcessingResult,
} from "./processor";


/* =========================================================
   NOTIFICATION WORKER ENDPOINT
   AUD-142.2.4.4
========================================================= */

type WorkerEndpointDependencies = {

  cutoverReady: boolean;

  enabled: string | undefined;

  secret: string | undefined;

  run(): Promise<ProcessingResult>;

};


/* =========================================================
   RESPONSE
========================================================= */

function jsonResponse(
  status: number,
  body: { status: string },
  extraHeaders: Record<string, string> = {},
) {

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


/* =========================================================
   CONSTANT-TIME SECRET VALIDATION
========================================================= */

function isAuthorized(
  authorization: string | null,
  secret: string,
) {

  const match = authorization?.match(
    /^Bearer ([a-f0-9]{64})$/,
  );

  if (!match) {

    return false;

  }

  return timingSafeEqual(

    Buffer.from(match[1], "utf8"),

    Buffer.from(secret, "utf8"),

  );

}


/* =========================================================
   PROCESS INTERNAL REQUEST
========================================================= */

export async function handleNotificationWorkerRequest(

  request: Request,

  dependencies: WorkerEndpointDependencies,

): Promise<Response> {

  /* =======================================================
     1. REQUIRE POST
  ======================================================= */

  if (request.method !== "POST") {

    return jsonResponse(
      405,
      { status: "method_not_allowed" },
      { Allow: "POST" },
    );

  }


  /* =======================================================
     2. REQUIRE EXPLICIT ACTIVATION
  ======================================================= */

  if (

    !dependencies.cutoverReady

    || dependencies.enabled !== "true"

  ) {

    return jsonResponse(
      404,
      { status: "disabled" },
    );

  }


  /* =======================================================
     3. VALIDATE SECRET CONFIGURATION
  ======================================================= */

  const secret = dependencies.secret;

  if (

    !secret

    || !/^[a-f0-9]{64}$/.test(secret)

  ) {

    return jsonResponse(
      503,
      { status: "unavailable" },
    );

  }


  /* =======================================================
     4. AUTHORIZE REQUEST
  ======================================================= */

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


  /* =======================================================
     5. EXECUTE TRUSTED PROCESSOR
  ======================================================= */

  try {

    const result = await dependencies.run();


    switch (result.status) {

      case "idle":

      case "sent":

      case "failure_recorded":

        return jsonResponse(

          200,

          { status: result.status },

        );


      case "reservation_expired":

      case "storage_error":

        return jsonResponse(

          503,

          { status: result.status },

        );


      default:

        return jsonResponse(

          503,

          { status: "unavailable" },

        );

    }

  } catch {

    // Never expose credentials, email addresses,
    // reservation tokens or raw provider errors.

    return jsonResponse(

      503,

      { status: "unavailable" },

    );

  }

}