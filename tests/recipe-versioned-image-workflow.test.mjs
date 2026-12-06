import test from "node:test";
import assert from "node:assert/strict";

import {
  executeRecipeImageWorkflow,
  parseRecipeImageSnapshot,
  isRecipeImageRevision,
  MAX_RECIPE_IMAGE_SIZE,
} from "../src/lib/recipes/versioned-image-workflow.ts";

const recipeId =
  "d4bb659d-a573-47fb-bfff-a00f52160e5a";

const reservationId =
  "85bd5402-4eca-49ab-9746-f2b3cb03e63c";

const originalPath =
  `recipes/${recipeId}/main.jpg`;

const versionedPath =
  `recipes/${recipeId}/main-${reservationId}.png`;

const oldAlt = "Original recipe image";

const newAlt = "Updated recipe image";

const png = () => new File(
  [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])],
  "test.png",
  { type: "image/png" },
);

const ok = (data) => ({
  data,
  error: null,
});

const error = (code) => ({
  data: null,
  error: { code },
});

function snapshot(
  path = originalPath,
  alt = oldAlt,
  revision = "4",
) {
  return {
    recipeId,
    imagePath: path,
    imageAlt: alt,
    revision,
  };
}

function makePort(overrides = {}) {
  const calls = [];

  const handlers = {
    snapshot: async () => ok(snapshot()),

    reserve: async () => ok({
      recipeId,
      reservationId,
      imagePath: versionedPath,
      expectedRevision: "4",
      expiresAt:
        new Date(Date.now() + 600000).toISOString(),
    }),

    upload: async () => ok({ path: versionedPath }),

    finalize: async () =>
      ok(snapshot(versionedPath, newAlt, "5")),

    edit: async (_id, revision, path, alt) =>
      ok(snapshot(
        path,
        alt,
        (
          BigInt(revision) +
          (
            path !== originalPath || alt !== oldAlt
              ? 1n
              : 0n
          )
        ).toString(),
      )),

    ...overrides,
  };

  const port = Object.fromEntries(
    Object.entries(handlers).map(
      ([name, handler]) => [
        name,
        async (...args) => {
          calls.push([name, ...args]);
          return handler(...args);
        },
      ],
    ),
  );

  return { port, calls };
}

function command(overrides = {}) {
  return {
    kind: "save",
    recipeId,
    expectedRevision: "4",
    imageAlt: newAlt,
    file: png(),
    ...overrides,
  };
}

test("VWF-A01 - Invalid revision and snapshot rejection", async () => {
  for (const invalid of [
    "",
    "01",
    "-1",
    "1.5",
    "9223372036854775808",
    4,
  ]) {
    assert.equal(isRecipeImageRevision(invalid), false);
  }

  assert.equal(
    isRecipeImageRevision("9223372036854775807"),
    true,
  );

  assert.equal(
    parseRecipeImageSnapshot(
      { ...snapshot(), imagePath: "foreign/image.png" },
      recipeId,
    ),
    null,
  );

  const { port, calls } = makePort();

  const result = await executeRecipeImageWorkflow(
    port,
    command({ expectedRevision: "04" }),
  );

  assert.equal(result.success, false);
  assert.equal(result.code, "invalid");
  assert.equal(calls.length, 0);
});

test("VWF-A02 - Invalid image rejected before reservation", async () => {
  const { port, calls } = makePort();

  for (const file of [
    new File(["<html>"], "fake.png", {
      type: "image/png",
    }),
    new File(
      [new Uint8Array(MAX_RECIPE_IMAGE_SIZE + 1)],
      "large.png",
    ),
    new File([], "empty.png"),
  ]) {
    const result = await executeRecipeImageWorkflow(
      port,
      command({ file }),
    );

    assert.equal(result.success, false);
    assert.equal(result.code, "invalid");
  }

  assert.equal(calls.length, 0);
});

test("VWF-A03 - Stale editor never adopts current revision", async () => {
  const { port, calls } = makePort({
    snapshot: async () =>
      ok(snapshot(originalPath, oldAlt, "5")),
  });

  const result = await executeRecipeImageWorkflow(
    port,
    command(),
  );

  assert.equal(result.success, false);
  assert.equal(result.code, "conflict");
  assert.deepEqual(calls, [["snapshot", recipeId]]);
});

test("VWF-A04 - Reserved upload uses exact server path", async () => {
  const { port, calls } = makePort();

  const file = png();

  const result = await executeRecipeImageWorkflow(
    port,
    command({ file }),
  );

  assert.equal(result.success, true);

  assert.deepEqual(
    result.snapshot,
    snapshot(versionedPath, newAlt, "5"),
  );

  assert.deepEqual(calls, [
    ["snapshot", recipeId],
    ["reserve", recipeId, "4", "png"],
    ["upload", versionedPath, file, "image/png"],
    ["finalize", recipeId, reservationId, newAlt],
  ]);
});

test("VWF-A05 - Unexpected reservation path blocks upload", async () => {
  const { port, calls } = makePort({
    reserve: async () => ok({
      recipeId,
      reservationId,
      imagePath: originalPath,
      expectedRevision: "4",
      expiresAt:
        new Date(Date.now() + 600000).toISOString(),
    }),
  });

  const result = await executeRecipeImageWorkflow(
    port,
    command(),
  );

  assert.equal(result.success, false);
  assert.equal(result.code, "uncertain");

  assert.deepEqual(
    calls.map(([name]) => name),
    ["snapshot", "reserve"],
  );
});

test("VWF-A06 - Upload failure never finalizes", async () => {
  const { port, calls } = makePort({
    upload: async () => error("STORAGE_ERROR"),
  });

  const result = await executeRecipeImageWorkflow(
    port,
    command(),
  );

  assert.equal(result.success, false);
  assert.equal(result.code, "upload_failed");

  assert.deepEqual(
    calls.map(([name]) => name),
    ["snapshot", "reserve", "upload"],
  );
});

test("VWF-A07 - Finalization conflict or uncertainty is preserved", async () => {
  for (const [finalize, expected] of [
    [
      async () => error("PT409"),
      "conflict",
    ],
    [
      async () => {
        throw new Error("Connection interrupted");
      },
      "uncertain",
    ],
    [
      async () => ok(snapshot(originalPath, oldAlt, "4")),
      "uncertain",
    ],
  ]) {
    const { port, calls } = makePort({ finalize });

    const result = await executeRecipeImageWorkflow(
      port,
      command(),
    );

    assert.equal(result.success, false);
    assert.equal(result.code, expected);

    assert.deepEqual(
      calls.map(([name]) => name),
      ["snapshot", "reserve", "upload", "finalize"],
    );
  }
});

test("VWF-A08 - ALT edits use original revision and no upload", async () => {
  for (const path of [originalPath, versionedPath]) {
    const { port, calls } = makePort({
      snapshot: async () =>
        ok(snapshot(path, oldAlt, "4")),

      edit: async () =>
        ok(snapshot(path, newAlt, "5")),
    });

    const result = await executeRecipeImageWorkflow(
      port,
      command({
        imageAlt: `  ${newAlt}  `,
        file: null,
      }),
    );

    assert.equal(result.success, true);

    assert.deepEqual(calls, [
      ["snapshot", recipeId],
      ["edit", recipeId, "4", path, newAlt],
    ]);
  }

  const unchanged = makePort();

  const result = await executeRecipeImageWorkflow(
    unchanged.port,
    command({
      file: null,
      imageAlt: oldAlt,
    }),
  );

  assert.equal(result.success, true);
  assert.equal(result.snapshot.revision, "4");
});

test("VWF-A09 - Conditional detachment delegates cleanup", async () => {
  const { port, calls } = makePort();

  const result = await executeRecipeImageWorkflow(
    port,
    {
      kind: "detach",
      recipeId,
      expectedRevision: "4",
    },
  );

  assert.equal(result.success, true);

  assert.deepEqual(
    result.snapshot,
    snapshot(null, null, "5"),
  );

  assert.deepEqual(calls, [
    ["snapshot", recipeId],
    ["edit", recipeId, "4", null, null],
  ]);

  const rejected = makePort({
    edit: async () => error("PT409"),
  });

  const conflict = await executeRecipeImageWorkflow(
    rejected.port,
    {
      kind: "detach",
      recipeId,
      expectedRevision: "4",
    },
  );

  assert.equal(conflict.success, false);
  assert.equal(conflict.code, "conflict");
});

test("VWF-A10 - Reservation quotas and empty ALT-only edits", async () => {
  const quota = makePort({
    reserve: async () => error("PT429"),
  });

  const quotaResult = await executeRecipeImageWorkflow(
    quota.port,
    command(),
  );

  assert.equal(quotaResult.success, false);
  assert.equal(quotaResult.code, "unavailable");

  assert.deepEqual(
    quota.calls.map(([name]) => name),
    ["snapshot", "reserve"],
  );

  const empty = makePort({
    snapshot: async () =>
      ok(snapshot(null, null, "4")),
  });

  const emptyResult = await executeRecipeImageWorkflow(
    empty.port,
    command({ file: null }),
  );

  assert.equal(emptyResult.success, false);
  assert.equal(emptyResult.code, "invalid");

  assert.deepEqual(
    empty.calls.map(([name]) => name),
    ["snapshot"],
  );
});
