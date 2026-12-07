import test from "node:test";

import assert from "node:assert/strict";

import {
  isRecipeImageCleanupClaim,
  processNextRecipeImageCleanup,
} from "../src/lib/recipe-image-cleanup/processor.ts";

/* =========================================================
   SYNTHETIC FIXTURES
========================================================= */

const NOW = Date.parse(
  "2026-12-07T21:00:00Z",
);

const RECIPE =
  "11111111-1111-4111-8111-111111111111";

const TOKEN =
  "22222222-2222-4222-8222-222222222222";

const PATH =
  `recipes/${RECIPE}/main-33333333-3333-4333-8333-333333333333.jpg`;

function date(offset) {
  return new Date(
    NOW + offset,
  ).toISOString();
}

function claim(overrides = {}) {
  return {
    status: "claimed",
    imagePath: PATH,
    recipeId: RECIPE,
    token: TOKEN,
    attempt: 1,
    leaseUntil: date(300_000),
    storageRequired: true,
    permitExpiresAt: date(45_000),
    ...overrides,
  };
}

function scenario({
  response = claim(),

  onClaim = async () => response,

  onRemove = async () => [
    { name: PATH },
  ],

  onVerify = async () => "absent",

  onFinish = async (_token, error) =>
    error ? "pending" : "completed",

  now = () => NOW,
} = {}) {
  const calls = [];

  const dependencies = {
    now,

    repository: {
      async claim() {
        calls.push(["claim"]);

        return onClaim();
      },

      async finish(token, error) {
        calls.push([
          "finish",
          token,
          error,
        ]);

        return onFinish(
          token,
          error,
        );
      },
    },

    storage: {
      async remove(path) {
        calls.push([
          "remove",
          path,
        ]);

        return onRemove(path);
      },

      async verifyAbsence(path) {
        calls.push([
          "verify",
          path,
        ]);

        return onVerify(path);
      },
    },
  };

  return {
    calls,

    run: () =>
      processNextRecipeImageCleanup(
        dependencies,
      ),
  };
}

function failure(code, queueStatus = "pending") {
  return {
    status: "failure_recorded",
    errorCode: code,
    queueStatus,
  };
}

/* =========================================================
   PROCESSOR ACCEPTANCE
========================================================= */

test("RCP-A01 - Idle worker performs no mutations", async () => {
  const s = scenario({
    response: { status: "idle" },
  });

  assert.deepEqual(
    await s.run(),
    { status: "idle" },
  );

  assert.deepEqual(
    s.calls,
    [["claim"]],
  );
});

test("RCP-A02 - Busy and deferred claims perform no mutations", async () => {
  for (const status of [
    "busy",
    "deferred",
  ]) {
    const s = scenario({
      response: { status },
    });

    assert.deepEqual(
      await s.run(),
      { status },
    );

    assert.deepEqual(
      s.calls,
      [["claim"]],
    );
  }
});

test("RCP-A03 - Claim RPC failure stops processing", async () => {
  const s = scenario({
    onClaim: async () => {
      throw new Error(
        "Simulated connection failure",
      );
    },
  });

  assert.deepEqual(
    await s.run(),
    { status: "claim_unavailable" },
  );

  assert.deepEqual(
    s.calls,
    [["claim"]],
  );
});

test("RCP-A04 - Malformed claims are rejected", async () => {
  for (const response of [
    null,
    [],
    {},
    { status: "unexpected" },
    { status: "claimed" },
  ]) {
    const s = scenario({
      response,
    });

    assert.deepEqual(
      await s.run(),
      { status: "invalid_claim" },
    );

    assert.deepEqual(
      s.calls,
      [["claim"]],
    );
  }
});

test("RCP-A05 - Legacy and cross-recipe paths are rejected", async () => {
  for (const path of [
    `recipes/${RECIPE}/main.jpg`,

    "recipes/44444444-4444-4444-8444-444444444444/main-33333333-3333-4333-8333-333333333333.jpg",

    `recipes/${RECIPE}/../main.jpg`,

    `recipe-comment-images/${RECIPE}/main.jpg`,
  ]) {
    const s = scenario({
      response: claim({
        imagePath: path,
      }),
    });

    assert.deepEqual(
      await s.run(),
      { status: "invalid_claim" },
    );

    assert.deepEqual(
      s.calls,
      [["claim"]],
    );
  }
});

test("RCP-A06 - Invalid token, attempt and timestamp are rejected", () => {
  for (const overrides of [
    { token: "invalid" },
    { attempt: 0 },
    { attempt: 6 },
    { attempt: 1.5 },
    { attempt: "1" },
    { leaseUntil: "invalid" },
    { storageRequired: "true" },
    { recipeId: "invalid" },
  ]) {
    assert.equal(
      isRecipeImageCleanupClaim(
        claim(overrides),
      ),
      false,
    );
  }
});

test("RCP-A07 - Insufficient lease prevents deletion", async () => {
  const s = scenario({
    response: claim({
      leaseUntil: date(60_000),
    }),
  });

  assert.deepEqual(
    await s.run(),
    { status: "lease_unavailable" },
  );

  assert.deepEqual(
    s.calls,
    [["claim"]],
  );
});

test("RCP-A08 - Insufficient permit prevents deletion", async () => {
  const s = scenario({
    response: claim({
      permitExpiresAt: date(20_000),
    }),
  });

  assert.deepEqual(
    await s.run(),
    { status: "permit_unavailable" },
  );

  assert.deepEqual(
    s.calls,
    [["claim"]],
  );
});

test("RCP-A09 - Inconsistent permit contracts are rejected", () => {
  for (const overrides of [
    {
      permitExpiresAt: null,
    },
    {
      permitExpiresAt: "invalid",
    },
    {
      permitExpiresAt: date(400_000),
    },
    {
      storageRequired: false,
      permitExpiresAt: date(45_000),
    },
  ]) {
    assert.equal(
      isRecipeImageCleanupClaim(
        claim(overrides),
      ),
      false,
    );
  }
});

test("RCP-A10 - Exact removal and absence complete one task", async () => {
  const s = scenario();

  assert.deepEqual(
    await s.run(),
    {
      status: "completed",
      evidence: "storage_removed_and_absent",
    },
  );

  assert.deepEqual(
    s.calls,
    [
      ["claim"],
      ["remove", PATH],
      ["verify", PATH],
      ["finish", TOKEN, null],
    ],
  );
});

test("RCP-A11 - Unexpected removal path or count records failure", async () => {
  for (const result of [
    [{ name: "unexpected-path" }],

    [
      { name: PATH },
      { name: "unexpected-path" },
    ],

    null,

    { name: PATH },
  ]) {
    const s = scenario({
      onRemove: async () => result,
    });

    assert.deepEqual(
      await s.run(),
      failure("storage_error"),
    );

    assert.deepEqual(
      s.calls,
      [
        ["claim"],
        ["remove", PATH],
        ["finish", TOKEN, "storage_error"],
      ],
    );
  }
});

test("RCP-A12 - Empty Storage response never completes a task", async () => {
  const s = scenario({
    onRemove: async () => [],
  });

  assert.deepEqual(
    await s.run(),
    failure("storage_error"),
  );

  assert.deepEqual(
    s.calls,
    [
      ["claim"],
      ["remove", PATH],
      ["finish", TOKEN, "storage_error"],
    ],
  );
});

test("RCP-A13 - Storage exception records bounded failure", async () => {
  const s = scenario({
    onRemove: async () => {
      throw new Error(
        "Simulated Storage error",
      );
    },

    onFinish: async () => "failed",
  });

  assert.deepEqual(
    await s.run(),
    failure(
      "storage_error",
      "failed",
    ),
  );

  assert.deepEqual(
    s.calls,
    [
      ["claim"],
      ["remove", PATH],
      ["finish", TOKEN, "storage_error"],
    ],
  );
});

test("RCP-A14 - Object still present prevents completion", async () => {
  const s = scenario({
    onVerify: async () => "present",
  });

  assert.deepEqual(
    await s.run(),
    failure("verification_failed"),
  );

  assert.deepEqual(
    s.calls,
    [
      ["claim"],
      ["remove", PATH],
      ["verify", PATH],
      ["finish", TOKEN, "verification_failed"],
    ],
  );
});

test("RCP-A15 - Uncertain verification prevents completion", async () => {
  for (const onVerify of [
    async () => "unknown",

    async () => {
      throw new Error(
        "Simulated reader failure",
      );
    },
  ]) {
    const s = scenario({
      onVerify,
    });

    assert.deepEqual(
      await s.run(),
      failure("verification_failed"),
    );

    assert.deepEqual(
      s.calls,
      [
        ["claim"],
        ["remove", PATH],
        ["verify", PATH],
        ["finish", TOKEN, "verification_failed"],
      ],
    );
  }
});

test("RCP-A16 - Uncertain completion never triggers another mutation", async () => {
  for (const onFinish of [
    async () => "unexpected",

    async () => {
      throw new Error(
        "Simulated lost completion response",
      );
    },
  ]) {
    const s = scenario({
      onFinish,
    });

    assert.deepEqual(
      await s.run(),
      { status: "state_unknown" },
    );

    assert.deepEqual(
      s.calls,
      [
        ["claim"],
        ["remove", PATH],
        ["verify", PATH],
        ["finish", TOKEN, null],
      ],
    );
  }
});

test("RCP-A17 - Unconfirmed failure is not reported as recorded", async () => {
  for (const onFinish of [
    async () => "completed",

    async () => {
      throw new Error(
        "Simulated lost failure response",
      );
    },
  ]) {
    const s = scenario({
      onRemove: async () => [],
      onFinish,
    });

    assert.deepEqual(
      await s.run(),
      { status: "state_unknown" },
    );

    assert.deepEqual(
      s.calls,
      [
        ["claim"],
        ["remove", PATH],
        ["finish", TOKEN, "storage_error"],
      ],
    );
  }
});

test("RCP-A18 - Already absent object requires verification but no deletion", async () => {
  const s = scenario({
    response: claim({
      storageRequired: false,
      permitExpiresAt: null,
    }),
  });

  assert.deepEqual(
    await s.run(),
    {
      status: "completed",
      evidence: "storage_already_absent",
    },
  );

  assert.deepEqual(
    s.calls,
    [
      ["claim"],
      ["verify", PATH],
      ["finish", TOKEN, null],
    ],
  );
});

test("RCP-A19 - Metadata absence alone cannot complete a present object", async () => {
  const s = scenario({
    response: claim({
      storageRequired: false,
      permitExpiresAt: null,
    }),

    onVerify: async () => "present",
  });

  assert.deepEqual(
    await s.run(),
    failure("verification_failed"),
  );

  assert.deepEqual(
    s.calls,
    [
      ["claim"],
      ["verify", PATH],
      ["finish", TOKEN, "verification_failed"],
    ],
  );
});

test("RCP-A20 - Expired lease prevents final state mutation", async () => {
  let clock = NOW;

  const s = scenario({
    now: () => clock,

    onVerify: async () => {
      clock = NOW + 301_000;

      return "absent";
    },
  });

  assert.deepEqual(
    await s.run(),
    { status: "state_unknown" },
  );

  assert.deepEqual(
    s.calls,
    [
      ["claim"],
      ["remove", PATH],
      ["verify", PATH],
    ],
  );
});