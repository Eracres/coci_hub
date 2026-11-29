/* =========================================================
   NOTIFICATION PROCESSOR
   AUD-142.2.4.2
========================================================= */

export type NotificationEventType =
  | "recipe_submitted"
  | "recipe_returned"
  | "recipe_approved";


export type ClaimedNotification = {

  notification_id: string;

  event_type: NotificationEventType;

  recipe_id: string;

  author_id: string;

  recipe_title: string;

  recipe_slug: string;

  submission_type: "new" | "resubmission" | null;

  review_notes: string | null;

  attempt_count: number;

  lease_token: string;

  lease_expires_at: string;

};


export type NotificationDeliveryContext = {

  notification_id: string;

  author_id: string;

  author_email: string | null;

  author_display_name: string | null;

  author_username: string | null;

};


/* =========================================================
   NOTIFICATION REPOSITORY CONTRACT
========================================================= */

export interface NotificationRepository {

  claim(): Promise<ClaimedNotification | null>;


  getContext(
    notificationId: string,
    leaseToken: string,
  ): Promise<NotificationDeliveryContext>;


  complete(
    notificationId: string,
    leaseToken: string,
    providerMessageId: string,
  ): Promise<void>;


  fail(
    notificationId: string,
    leaseToken: string,
    errorCode: string,
    retryable: boolean,
  ): Promise<void>;

}


/* =========================================================
   EMAIL PROVIDER CONTRACT
========================================================= */

export type DeliveryResult =

  | {

      status: "accepted";

      messageId: string;

    }

  | {

      status: "rejected";

      retryable: boolean;

      errorCode?:
        | "payload_changed"
        | "payload_prepare_failed"
        | "provider_idempotency_conflict"
        | "provider_unknown"
        | "lease_too_short";

    };


export interface NotificationProvider {

  deliver(
    input: {

      notification: ClaimedNotification;

      context: NotificationDeliveryContext;

      idempotencyKey: string;

    },
  ): Promise<DeliveryResult>;

}


/* =========================================================
   PROCESSING RESULT
========================================================= */

export type ProcessingResult =

  | {

      status: "idle";

    }

  | {

      status: "sent";

      notificationId: string;

    }

  | {

      status: "failure_recorded";

      notificationId: string;

      retryable: boolean;

      errorCode: string;

    }

  | {

      status: "reservation_expired";

      notificationId: string;

    }

  | {

      status: "storage_error";

      phase:
        | "claim"
        | "context"
        | "complete"
        | "fail";

      notificationId?: string;

    };


type ProcessorDependencies = {

  repository: NotificationRepository;

  provider: NotificationProvider;

  now?: () => number;

};


/* =========================================================
   PROCESS ONE NOTIFICATION
========================================================= */

export async function processNextNotification(

  dependencies: ProcessorDependencies,

): Promise<ProcessingResult> {

  const {
    repository,
    provider,
    now = Date.now,
  } = dependencies;


  let notification: ClaimedNotification | null;


  /* =======================================================
     1. CLAIM NOTIFICATION
  ======================================================= */

  try {

    notification = await repository.claim();

  } catch {

    return {
      status: "storage_error",
      phase: "claim",
    };

  }


  if (!notification) {

    return {
      status: "idle",
    };

  }


  const job = notification;

  const notificationId = job.notification_id;

  const leaseToken = job.lease_token;


  /* =======================================================
     FAILURE REGISTRATION
  ======================================================= */

  async function recordFailure(

    errorCode: string,

    retryable: boolean,

  ): Promise<ProcessingResult> {

    try {

      await repository.fail(

        notificationId,

        leaseToken,

        errorCode,

        retryable,

      );

      return {

        status: "failure_recorded",

        notificationId,

        retryable,

        errorCode,

      };

    } catch {

      return {

        status: "storage_error",

        phase: "fail",

        notificationId,

      };

    }

  }


  /* =======================================================
     2. VERIFY LEASE
  ======================================================= */

  const leaseExpiresAt =
    Date.parse(job.lease_expires_at);


  if (

    !Number.isFinite(leaseExpiresAt)

    || leaseExpiresAt <= now()

  ) {

    return {

      status: "reservation_expired",

      notificationId,

    };

  }


  /* =======================================================
     3. LOAD DELIVERY CONTEXT
  ======================================================= */

  let context: NotificationDeliveryContext;


  try {

    context = await repository.getContext(

      notificationId,

      leaseToken,

    );

  } catch {

    return {

      status: "storage_error",

      phase: "context",

      notificationId,

    };

  }


  if (

    context.notification_id !== notificationId

    || context.author_id !== job.author_id

  ) {

    return {

      status: "storage_error",

      phase: "context",

      notificationId,

    };

  }


  /* =======================================================
     4. VERIFY RECIPIENT
  ======================================================= */

  const requiresAuthorEmail =

    job.event_type !== "recipe_submitted";


  if (

    requiresAuthorEmail

    && !context.author_email?.trim()

  ) {

    return recordFailure(

      "recipient_missing",

      false,

    );

  }


  /* =======================================================
     5. VERIFY REMAINING LEASE TIME
  ======================================================= */

  const remainingLeaseTime =

    leaseExpiresAt - now();


  if (remainingLeaseTime <= 0) {

    return {

      status: "reservation_expired",

      notificationId,

    };

  }


  if (remainingLeaseTime < 30_000) {

    return recordFailure(

      "lease_too_short",

      true,

    );

  }


  /* =======================================================
     6. STABLE IDEMPOTENCY KEY
  ======================================================= */

  const idempotencyKey =

    `cocihub-recipe-${notificationId}`;


  /* =======================================================
     7. PROVIDER DELIVERY
  ======================================================= */

  let delivery: DeliveryResult;


  try {

    delivery = await provider.deliver({

      notification: job,

      context,

      idempotencyKey,

    });

  } catch {

    // The provider may have accepted the email before
    // the connection failed. Never assume it was rejected.

    return recordFailure(

      "provider_unknown",

      true,

    );

  }


  if (delivery.status === "rejected") {

    return recordFailure(

      delivery.errorCode ??

        (delivery.retryable

          ? "provider_temporary"

          : "provider_permanent"),

      delivery.retryable,

    );

  }


  /* =======================================================
     8. VERIFY PROVIDER MESSAGE IDENTIFIER
  ======================================================= */

  const messageId = delivery.messageId?.trim();


  if (

    !messageId

    || messageId.length > 200

    || /[\u0000-\u001f\u007f]/.test(messageId)

  ) {

    return recordFailure(

      "invalid_provider_response",

      true,

    );

  }


  /* =======================================================
     9. COMPLETE NOTIFICATION
  ======================================================= */

  try {

    await repository.complete(

      notificationId,

      leaseToken,

      messageId,

    );

  } catch {

    // The provider has accepted the email.
    // Do not explicitly reschedule it here.
    // The database lease recovery will handle the job.

    return {

      status: "storage_error",

      phase: "complete",

      notificationId,

    };

  }


  return {

    status: "sent",

    notificationId,

  };

}