/* =========================================================
   CociHub
   Audit 14.4.5B.2
   Main recipe image cleanup processor
========================================================= */

/* =========================================================
   TYPES
========================================================= */

export type CleanupFailureCode =
  | "storage_error"
  | "timeout"
  | "verification_failed";

export type RecipeImageCleanupClaim = {
  status: "claimed";
  imagePath: string;
  recipeId: string;
  token: string;
  attempt: number;
  leaseUntil: string;
  storageRequired: boolean;
  permitExpiresAt: string | null;
};

export type RecipeImageCleanupRepository = {
  claim(): Promise<unknown>;

  finish(
    token: string,
    error: CleanupFailureCode | null,
  ): Promise<unknown>;
};

export type RecipeImageCleanupStorage = {
  remove(
    path: string,
  ): Promise<unknown>;

  verifyAbsence(
    path: string,
  ): Promise<
    "absent" | "present" | "unknown"
  >;
};

export type RecipeImageCleanupDependencies = {
  repository: RecipeImageCleanupRepository;
  storage: RecipeImageCleanupStorage;
  now?: () => number;
};

export type RecipeImageCleanupResult =
  | { status: "idle" }
  | { status: "busy" }
  | { status: "deferred" }
  | { status: "claim_unavailable" }
  | { status: "invalid_claim" }
  | { status: "lease_unavailable" }
  | { status: "permit_unavailable" }
  | { status: "state_unknown" }
  | {
      status: "failure_recorded";
      errorCode: CleanupFailureCode;
      queueStatus: "pending" | "failed";
    }
  | {
      status: "completed";
      evidence:
        | "storage_removed_and_absent"
        | "storage_already_absent";
    };

/* =========================================================
   CONSTANTS
========================================================= */

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const VERSIONED_FILE =
  /^main-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/;

const LEASE_MARGIN_MS = 60_000;

const PERMIT_MARGIN_MS = 20_000;

/* =========================================================
   VALIDATION HELPERS
========================================================= */

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isTimestamp(
  value: unknown,
): value is string {
  return (
    typeof value === "string" &&
    Number.isFinite(Date.parse(value))
  );
}

export function isVersionedRecipeCleanupPath(
  path: unknown,
  recipeId: unknown,
): path is string {
  if (
    typeof path !== "string" ||
    typeof recipeId !== "string" ||
    !UUID.test(recipeId)
  ) {
    return false;
  }

  const parts = path.split("/");

  return (
    parts.length === 3 &&
    parts[0] === "recipes" &&
    parts[1] === recipeId &&
    VERSIONED_FILE.test(parts[2])
  );
}

/* =========================================================
   VALIDATE SERVER-ISSUED CLAIM
========================================================= */

export function isRecipeImageCleanupClaim(
  value: unknown,
): value is RecipeImageCleanupClaim {
  if (!isRecord(value)) {
    return false;
  }

  if (
    value.status !== "claimed" ||

    !isVersionedRecipeCleanupPath(
      value.imagePath,
      value.recipeId,
    ) ||

    typeof value.token !== "string" ||
    !UUID.test(value.token) ||

    typeof value.attempt !== "number" ||
    !Number.isInteger(value.attempt) ||
    value.attempt < 1 ||
    value.attempt > 5 ||

    !isTimestamp(value.leaseUntil) ||

    typeof value.storageRequired !== "boolean"
  ) {
    return false;
  }

  if (value.storageRequired) {
    return (
      isTimestamp(value.permitExpiresAt) &&

      Date.parse(value.permitExpiresAt) <=
        Date.parse(value.leaseUntil)
    );
  }

  return value.permitExpiresAt === null;
}

/* =========================================================
   EXACT STORAGE RESULT VALIDATION
========================================================= */

function confirmsExactRemoval(
  result: unknown,
  path: string,
): boolean {
  return (
    Array.isArray(result) &&

    result.length === 1 &&

    isRecord(result[0]) &&

    result[0].name === path
  );
}

/* =========================================================
   SAFE FAILURE REGISTRATION
========================================================= */

async function recordFailure(
  repository: RecipeImageCleanupRepository,
  claim: RecipeImageCleanupClaim,
  code: CleanupFailureCode,
  now: () => number,
): Promise<RecipeImageCleanupResult> {
  if (
    Date.parse(claim.leaseUntil) <= now()
  ) {
    return {
      status: "state_unknown",
    };
  }

  try {
    const result =
      await repository.finish(
        claim.token,
        code,
      );

    if (
      result !== "pending" &&
      result !== "failed"
    ) {
      return {
        status: "state_unknown",
      };
    }

    return {
      status: "failure_recorded",
      errorCode: code,
      queueStatus: result,
    };
  } catch {
    return {
      status: "state_unknown",
    };
  }
}

/* =========================================================
   PROCESS EXACTLY ONE MAIN RECIPE IMAGE
========================================================= */

export async function processNextRecipeImageCleanup(
  dependencies: RecipeImageCleanupDependencies,
): Promise<RecipeImageCleanupResult> {
  const {
    repository,
    storage,
    now = Date.now,
  } = dependencies;

  let response: unknown;

  /* =======================================================
     01. CLAIM ONE SERVER-SELECTED TASK
  ======================================================= */

  try {
    response = await repository.claim();
  } catch {
    return {
      status: "claim_unavailable",
    };
  }

  if (!isRecord(response)) {
    return {
      status: "invalid_claim",
    };
  }

  if (
    response.status === "idle" ||
    response.status === "busy" ||
    response.status === "deferred"
  ) {
    return {
      status: response.status,
    };
  }

  if (!isRecipeImageCleanupClaim(response)) {
    return {
      status: "invalid_claim",
    };
  }

  const claim = response;

  const leaseAvailable = () =>
    Date.parse(claim.leaseUntil) -
      now() > LEASE_MARGIN_MS;

  const leaseUnexpired = () =>
    Date.parse(claim.leaseUntil) > now();

  /* =======================================================
     02. VALIDATE LEASE MARGIN
  ======================================================= */

  if (!leaseAvailable()) {
    return {
      status: "lease_unavailable",
    };
  }

  /* =======================================================
     03. DELETE ONLY THE AUTHORIZED OBJECT
  ======================================================= */

  if (claim.storageRequired) {
    const permitAvailable =
      claim.permitExpiresAt !== null &&

      Date.parse(claim.permitExpiresAt) -
        now() > PERMIT_MARGIN_MS;

    if (!permitAvailable) {
      return {
        status: "permit_unavailable",
      };
    }

    let removal: unknown;

    try {
      removal =
        await storage.remove(
          claim.imagePath,
        );
    } catch {
      return recordFailure(
        repository,
        claim,
        "storage_error",
        now,
      );
    }

    // An empty or unexpected response is not evidence
    // of successful physical deletion.

    if (
      !confirmsExactRemoval(
        removal,
        claim.imagePath,
      )
    ) {
      return recordFailure(
        repository,
        claim,
        "storage_error",
        now,
      );
    }
  }

  /* =======================================================
     04. INDEPENDENT STORAGE ABSENCE VERIFICATION
  ======================================================= */

  if (!leaseUnexpired()) {
    return {
      status: "state_unknown",
    };
  }

  let absence:
    | "absent"
    | "present"
    | "unknown";

  try {
    absence =
      await storage.verifyAbsence(
        claim.imagePath,
      );
  } catch {
    return recordFailure(
      repository,
      claim,
      "verification_failed",
      now,
    );
  }

  if (absence !== "absent") {
    return recordFailure(
      repository,
      claim,
      "verification_failed",
      now,
    );
  }

  /* =======================================================
     05. COMPLETE SESSION-BOUND CLAIM
  ======================================================= */

  if (!leaseUnexpired()) {
    return {
      status: "state_unknown",
    };
  }

  try {
    const result =
      await repository.finish(
        claim.token,
        null,
      );

    if (result !== "completed") {
      return {
        status: "state_unknown",
      };
    }
  } catch {
    // Completion may have committed even if the
    // response was interrupted.
    //
    // Never issue a second mutation to overwrite
    // an uncertain terminal state.

    return {
      status: "state_unknown",
    };
  }

  return {
    status: "completed",

    evidence: claim.storageRequired
      ? "storage_removed_and_absent"
      : "storage_already_absent",
  };
}