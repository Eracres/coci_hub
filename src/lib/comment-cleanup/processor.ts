/* =========================================================
   CociHub - Community image cleanup processor
   Phase D: dependency-independent processing
========================================================= */

export type CleanupTask = {
  path: string;
  comment_id: string;
  author_id: string;
  attempt_count: number;
  lease_token: string;
  lease_expires_at: string;
};

export type CleanupFailureCode =
  | "authorization_rejected"
  | "authorization_unavailable"
  | "storage_uncertain";

export type StorageRemovalResult =
  | "removed"
  | "empty";

export type CleanupRepository = {
  claim(): Promise<unknown>;
  authorize(task: CleanupTask): Promise<boolean>;
  complete(task: CleanupTask): Promise<void>;
  fail(
    task: CleanupTask,
    code: CleanupFailureCode,
    retryable: boolean,
  ): Promise<"pending" | "failed">;
};

export type CleanupStorage = {
  remove(task: CleanupTask): Promise<StorageRemovalResult>;
};

export type CleanupResult =
  | { status: "idle" }
  | { status: "claim_unavailable" }
  | { status: "invalid_claim" }
  | { status: "lease_unavailable" }
  | { status: "state_unknown" }
  | {
      status: "failure_recorded";
      errorCode: CleanupFailureCode;
      queueStatus: "pending" | "failed";
    }
  | {
      status: "completed";
      evidence:
        | "storage_reported_removed"
        | "metadata_absence_only";
    };

export type CleanupDependencies = {
  repository: CleanupRepository;
  storage: CleanupStorage;
  now?: () => number;
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const FILE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

const LEASE_MARGIN_MS = 60_000;


/* =========================================================
   VALIDATE CLAIMED TASK
========================================================= */

export function isCleanupTask(
  value: unknown,
): value is CleanupTask {
  if (
    typeof value !== "object"
    || value === null
  ) {
    return false;
  }

  const task = value as Partial<CleanupTask>;

  if (
    typeof task.path !== "string"
    || typeof task.comment_id !== "string"
    || typeof task.author_id !== "string"
    || typeof task.lease_token !== "string"
    || typeof task.lease_expires_at !== "string"
    || typeof task.attempt_count !== "number"
  ) {
    return false;
  }

  if (
    !UUID.test(task.comment_id)
    || !UUID.test(task.author_id)
    || !UUID.test(task.lease_token)
    || !Number.isInteger(task.attempt_count)
    || task.attempt_count < 1
    || task.attempt_count > 5
    || !Number.isFinite(
      Date.parse(task.lease_expires_at),
    )
  ) {
    return false;
  }

  const parts = task.path.split("/");

  return (
    parts.length === 3
    && parts[0] === task.author_id
    && parts[1] === task.comment_id
    && FILE.test(parts[2])
  );
}


/* =========================================================
   BOUNDED FAILURE REGISTRATION
========================================================= */

async function recordFailure(
  repository: CleanupRepository,
  task: CleanupTask,
  code: CleanupFailureCode,
  retryable: boolean,
): Promise<CleanupResult> {
  try {
    const queueStatus = await repository.fail(
      task,
      code,
      retryable,
    );

    if (
      queueStatus !== "pending"
      && queueStatus !== "failed"
    ) {
      return { status: "state_unknown" };
    }

    return {
      status: "failure_recorded",
      errorCode: code,
      queueStatus,
    };
  } catch {
    // A failed or uncertain RPC must not be reported
    // as a successfully registered failure.
    return { status: "state_unknown" };
  }
}


/* =========================================================
   PROCESS EXACTLY ONE RESERVED TASK
========================================================= */

export async function processNextCommentImageCleanup(
  dependencies: CleanupDependencies,
): Promise<CleanupResult> {
  const {
    repository,
    storage,
    now = Date.now,
  } = dependencies;

  let claimed: unknown;

  try {
    claimed = await repository.claim();
  } catch {
    return { status: "claim_unavailable" };
  }

  if (claimed === null) {
    return { status: "idle" };
  }

  if (!isCleanupTask(claimed)) {
    return { status: "invalid_claim" };
  }

  const task = claimed;

  const leaseAvailable = () =>
    Date.parse(task.lease_expires_at)
      - now() > LEASE_MARGIN_MS;

  if (!leaseAvailable()) {
    return { status: "lease_unavailable" };
  }

  let authorized: boolean;

  try {
    authorized = await repository.authorize(task);
  } catch {
    return recordFailure(
      repository,
      task,
      "authorization_unavailable",
      true,
    );
  }

  if (authorized !== true) {
    return recordFailure(
      repository,
      task,
      "authorization_rejected",
      false,
    );
  }

  // Never start external deletion with an almost
  // expired reservation.
  if (!leaseAvailable()) {
    return { status: "lease_unavailable" };
  }

  let removal: StorageRemovalResult;

  try {
    removal = await storage.remove(task);

    if (removal !== "removed" && removal !== "empty") {
      throw new Error("Invalid Storage result");
    }
  } catch {
    return recordFailure(
      repository,
      task,
      "storage_uncertain",
      true,
    );
  }

  try {
    // SQL revalidates the lease, references,
    // reservations and absence of Storage metadata.
    await repository.complete(task);
  } catch {
    // Completion may have committed even if the
    // network response was lost. Do not overwrite
    // an uncertain terminal state.
    return { status: "state_unknown" };
  }

  return {
    status: "completed",
    evidence: removal === "removed"
      ? "storage_reported_removed"
      : "metadata_absence_only",
  };
}
