import type {
  PreparedDeliveryPayload,
} from "./delivery-payload";

import type {
  DeliveryResult,
} from "./processor";


/* =========================================================
   RESEND TRANSPORT
   AUD-142.2.4.3
========================================================= */

const RESEND_ENDPOINT =
  "https://api.resend.com/emails";

const REQUEST_TIMEOUT_MS = 15_000;

const MINIMUM_LEASE_MS = 30_000;


type ResendTransportInput = {

  apiKey: string;

  idempotencyKey: string;

  payload: PreparedDeliveryPayload;

  leaseExpiresAt: string;

  prepare: (hash: string) => Promise<boolean>;

  fetcher?: typeof fetch;

  now?: () => number;

};


/* =========================================================
   SEND PREPARED EMAIL
========================================================= */

export async function deliverWithResend(

  input: ResendTransportInput,

): Promise<DeliveryResult> {

  const {

    apiKey,

    idempotencyKey,

    payload,

    leaseExpiresAt,

    prepare,

    fetcher = fetch,

    now = Date.now,

  } = input;


  /* =======================================================
     1. VERIFY REMAINING LEASE
  ======================================================= */

  const expiresAt =
    Date.parse(leaseExpiresAt);


  function hasEnoughTime() {

    return (

      Number.isFinite(expiresAt)

      && expiresAt - now() >= MINIMUM_LEASE_MS

    );

  }


  if (!hasEnoughTime()) {

    return {

      status: "rejected",

      retryable: true,

      errorCode: "lease_too_short",

    };

  }


  /* =======================================================
     2. REGISTER OR VERIFY PAYLOAD HASH
  ======================================================= */

  let payloadAccepted: boolean;


  try {

    payloadAccepted = await prepare(
      payload.hash,
    );

  } catch {

    return {

      status: "rejected",

      retryable: true,

      errorCode: "payload_prepare_failed",

    };

  }


  if (payloadAccepted !== true) {

    return {

      status: "rejected",

      retryable: false,

      errorCode: "payload_changed",

    };

  }


  // The database operation may have consumed
  // part of the remaining reservation time.

  if (!hasEnoughTime()) {

    return {

      status: "rejected",

      retryable: true,

      errorCode: "lease_too_short",

    };

  }


  /* =======================================================
     3. SEND EXACT PREPARED REQUEST BODY
  ======================================================= */

  try {

    const response = await fetcher(

      RESEND_ENDPOINT,

      {

        method: "POST",

        headers: {

          Authorization: `Bearer ${apiKey}`,

          "Content-Type": "application/json",

          "Idempotency-Key": idempotencyKey,

        },

        body: payload.body,

        cache: "no-store",

        redirect: "error",

        signal: AbortSignal.timeout(
          REQUEST_TIMEOUT_MS,
        ),

      },

    );


    /* =====================================================
       4. SUCCESSFUL RESPONSE
    ===================================================== */

    if (response.ok) {

      const data: unknown =
        await response.json();


      if (

        typeof data === "object"

        && data !== null

        && "id" in data

        && typeof data.id === "string"

        && data.id.trim().length > 0

      ) {

        return {

          status: "accepted",

          messageId: data.id,

        };

      }


      // The request may have been accepted, even
      // if the response is incomplete.

      return {

        status: "rejected",

        retryable: true,

        errorCode: "provider_unknown",

      };

    }


    /* =====================================================
       5. IDEMPOTENCY CONFLICTS
    ===================================================== */

    if (response.status === 409) {

      const data: unknown =
        await response.json();


      const errorName =

        typeof data === "object"

        && data !== null

        && "name" in data

          ? data.name

          : null;


      if (
        errorName === "concurrent_idempotent_requests"
      ) {

        return {

          status: "rejected",

          retryable: true,

        };

      }


      return {

        status: "rejected",

        retryable: false,

        errorCode: "provider_idempotency_conflict",

      };

    }


    /* =====================================================
       6. HTTP ERROR CLASSIFICATION
    ===================================================== */

    const retryable =

      response.status === 408

      || response.status === 429

      || response.status >= 500;


    return {

      status: "rejected",

      retryable,

    };

  } catch {

    /* =====================================================
       NETWORK FAILURE, TIMEOUT OR INVALID RESPONSE

       Do not assume that the provider rejected
       the request.
    ===================================================== */

    return {

      status: "rejected",

      retryable: true,

      errorCode: "provider_unknown",

    };

  }

}