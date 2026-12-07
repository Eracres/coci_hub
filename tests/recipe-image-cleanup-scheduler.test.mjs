import test from "node:test";

import assert from "node:assert/strict";

import {
  runScheduledRecipeCleanup,
  isTestSchedulerEnabled,
} from "../scripts/recipe-image-cleanup-scheduler.mjs";

const SECRET = "a".repeat(64);

function reply(status, body) {

  return Response.json(
    body,
    { status },
  );

}

test("RCS-A01 - Explicit TEST activation required", () => {

  const env = {
    NEXT_PUBLIC_SUPABASE_URL:
      "https://vvceibaxtpljppibrwyk.supabase.co",
    COCIHUB_RECIPE_IMAGE_CLEANUP_SCHEDULER_ENABLED:
      "true",
  };

  assert.equal(
    isTestSchedulerEnabled(env),
    true,
  );

  assert.equal(
    isTestSchedulerEnabled({}),
    false,
  );

  assert.equal(
    isTestSchedulerEnabled({
      ...env,
      COCIHUB_RECIPE_IMAGE_CLEANUP_SCHEDULER_ENABLED:
        "false",
    }),
    false,
  );

  assert.equal(
    isTestSchedulerEnabled({
      ...env,
      NEXT_PUBLIC_SUPABASE_URL:
        "https://other-project.supabase.co",
    }),
    false,
  );

});

test("RCS-A02 - Invalid secret prevents network access", async () => {

  let calls = 0;

  for (const secret of [
    undefined,
    "",
    "invalid",
    "g".repeat(64),
    SECRET + "\n",
  ]) {

    assert.equal(
      await runScheduledRecipeCleanup({
        secret,

        async fetchImpl() {
          calls++;
        },
      }),
      "configuration_invalid",
    );

  }

  assert.equal(calls, 0);

});

test("RCS-A03 - Exactly one authenticated local POST", async () => {

  let calls = 0;

  const result =
    await runScheduledRecipeCleanup({
      secret: SECRET,

      async fetchImpl(url, options) {

        calls++;

        assert.equal(
          url,
          "http://127.0.0.1:3000/api/internal/recipe-cleanup/process",
        );

        assert.equal(
          options.method,
          "POST",
        );

        assert.equal(
          options.headers.Authorization,
          `Bearer ${SECRET}`,
        );

        assert.equal(
          options.redirect,
          "error",
        );

        assert.equal(
          options.cache,
          "no-store",
        );

        assert.equal(
          options.body,
          undefined,
        );

        assert.ok(
          options.signal instanceof AbortSignal,
        );

        return reply(
          200,
          { status: "idle" },
        );

      },
    });

  assert.equal(result, "idle");

  assert.equal(calls, 1);

});

test("RCS-A04 - Controlled worker results", async () => {

  for (const status of [
    "idle",
    "busy",
    "deferred",
    "completed",
    "failure_recorded",
  ]) {

    assert.equal(
      await runScheduledRecipeCleanup({
        secret: SECRET,

        fetchImpl: async () =>
          reply(
            200,
            {
              status,
              token: "private-token",
              path: "private-image-path",
            },
          ),
      }),
      status,
    );

  }

});

test("RCS-A05 - Disabled and unauthorized endpoints stop scheduling", async () => {

  for (const [status, expected] of [
    [404, "disabled"],
    [401, "unauthorized"],
    [403, "unauthorized"],
  ]) {

    assert.equal(
      await runScheduledRecipeCleanup({
        secret: SECRET,

        fetchImpl: async () =>
          reply(
            status,
            { status: "private-response" },
          ),
      }),
      expected,
    );

  }

});

test("RCS-A06 - Network and unexpected responses remain unavailable", async () => {

  for (const fetchImpl of [

    async () =>
      reply(
        503,
        { status: "unavailable" },
      ),

    async () =>
      reply(
        200,
        { status: "unexpected" },
      ),

    async () =>
      new Response(
        "invalid JSON",
        { status: 200 },
      ),

    async () => {
      throw new Error(
        "Simulated network failure",
      );
    },

  ]) {

    assert.equal(
      await runScheduledRecipeCleanup({
        secret: SECRET,
        fetchImpl,
      }),
      "unavailable",
    );

  }

});
