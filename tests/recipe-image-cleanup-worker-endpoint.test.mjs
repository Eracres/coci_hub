import test from "node:test";
import assert from "node:assert/strict";

import {
  handleRecipeCleanupWorkerRequest,
} from "../src/lib/recipe-image-cleanup/worker-endpoint.ts";

const SECRET = "a".repeat(64);

const URL =
  "https://cocihub.example.test/api/internal/recipe-cleanup/process";

const handler = handleRecipeCleanupWorkerRequest;

function mocks() {
  const calls = [];

  const dependencies = {
    cutoverReady: true,
    enabled: "true",
    secret: SECRET,

    async run(...args) {
      calls.push(args);
      return { status: "idle" };
    },
  };

  return { dependencies, calls };
}

function request(
  authorization = `Bearer ${SECRET}`,
  method = "POST",
  body = undefined,
) {
  return new Request(URL, {
    method,
    body,
    headers: authorization === null
      ? {}
      : { Authorization: authorization },
  });
}

async function verify(response, code, status) {
  assert.equal(response.status, code);

  assert.deepEqual(
    await response.json(),
    { status },
  );

  assert.equal(
    response.headers.get("cache-control"),
    "no-store",
  );

  assert.equal(
    response.headers.get("referrer-policy"),
    "no-referrer",
  );

  assert.equal(
    response.headers.get("x-content-type-options"),
    "nosniff",
  );
}

test("RCE-A01 - Non-POST methods rejected", async () => {
  const { dependencies, calls } = mocks();

  for (const method of [
    "GET", "HEAD", "PUT",
    "PATCH", "DELETE", "OPTIONS",
  ]) {
    const response = await handler(
      request(null, method),
      dependencies,
    );

    await verify(response, 405, "method_not_allowed");

    assert.equal(
      response.headers.get("allow"),
      "POST",
    );
  }

  assert.equal(calls.length, 0);
});

test("RCE-A02 - Cutover lock prevents activation", async () => {
  const { dependencies, calls } = mocks();

  dependencies.cutoverReady = false;

  await verify(
    await handler(request(), dependencies),
    404,
    "disabled",
  );

  assert.equal(calls.length, 0);
});

test("RCE-A03 - Explicit activation required", async () => {
  const { dependencies, calls } = mocks();

  for (const enabled of [
    undefined, "", "false", "TRUE", "1",
  ]) {
    dependencies.enabled = enabled;

    await verify(
      await handler(request(), dependencies),
      404,
      "disabled",
    );
  }

  assert.equal(calls.length, 0);
});

test("RCE-A04 - Missing secret rejected", async () => {
  const { dependencies, calls } = mocks();

  dependencies.secret = undefined;

  await verify(
    await handler(request(), dependencies),
    503,
    "unavailable",
  );

  assert.equal(calls.length, 0);
});

test("RCE-A05 - Invalid secret rejected", async () => {
  const { dependencies, calls } = mocks();

  for (const secret of [
    "short",
    "g".repeat(64),
    "a".repeat(63),
    "a".repeat(65),
    SECRET + "\n",
  ]) {
    dependencies.secret = secret;

    await verify(
      await handler(request(), dependencies),
      503,
      "unavailable",
    );
  }

  assert.equal(calls.length, 0);
});

test("RCE-A06 - Missing authorization rejected", async () => {
  const { dependencies, calls } = mocks();

  const response = await handler(
    request(null),
    dependencies,
  );

  await verify(response, 401, "unauthorized");

  assert.equal(
    response.headers.get("www-authenticate"),
    "Bearer",
  );

  assert.equal(calls.length, 0);
});

test("RCE-A07 - Incorrect secret rejected", async () => {
  const { dependencies, calls } = mocks();

  await verify(
    await handler(
      request(`Bearer ${"b".repeat(64)}`),
      dependencies,
    ),
    401,
    "unauthorized",
  );

  assert.equal(calls.length, 0);
});

test("RCE-A08 - Malformed authorization rejected", async () => {
  const { dependencies, calls } = mocks();

  for (const authorization of [
    `Basic ${SECRET}`,
    "Bearer short",
    `Bearer ${SECRET}, Bearer ${SECRET}`,
    `Bearer ${"g".repeat(64)}`,
    `Bearer  ${SECRET}`,
  ]) {
    await verify(
      await handler(
        request(authorization),
        dependencies,
      ),
      401,
      "unauthorized",
    );
  }

  assert.equal(calls.length, 0);
});

test("RCE-A09 - One trusted invocation only", async () => {
  const { dependencies, calls } = mocks();

  const body = JSON.stringify({
    path: "untrusted-image-path",
    lease_token: "untrusted-token",
    limit: 500,
  });

  await verify(
    await handler(
      request(`Bearer ${SECRET}`, "POST", body),
      dependencies,
    ),
    200,
    "idle",
  );

  // No caller-controlled arguments reach the processor.

  assert.deepEqual(calls, [[]]);
});

test("RCE-A10 - Completion hides internal evidence", async () => {
  const { dependencies } = mocks();

  for (const evidence of [
    "storage_removed_and_absent",
    "storage_already_absent",
  ]) {
    dependencies.run = async () => ({
      status: "completed",
      evidence,
      path: "private-image-path",
      lease_token: "private-token",
    });

    await verify(
      await handler(request(), dependencies),
      200,
      "completed",
    );
  }
});

test("RCE-A11 - Recorded failures return controlled status", async () => {
  const { dependencies } = mocks();

  for (const queueStatus of ["pending", "failed"]) {
    dependencies.run = async () => ({
      status: "failure_recorded",
      errorCode: "storage_error",
      queueStatus,
    });

    await verify(
      await handler(request(), dependencies),
      200,
      "failure_recorded",
    );
  }
});

test("RCE-A12 - Uncertain results are not success", async () => {
  const { dependencies } = mocks();

  for (const status of [
    "claim_unavailable",
    "invalid_claim",
    "lease_unavailable",
    "permit_unavailable",
    "state_unknown",
  ]) {
    dependencies.run = async () => ({
      status,
      internal: "private-diagnostic",
    });

    await verify(
      await handler(request(), dependencies),
      503,
      "unavailable",
    );
  }
});

test("RCE-A13 - Exceptions never expose secrets", async () => {
  const { dependencies } = mocks();

  dependencies.run = async () => {
    throw new Error(
      "Simulated sensitive credentials and tokens",
    );
  };

  await verify(
    await handler(request(), dependencies),
    503,
    "unavailable",
  );
});

test("RCE-A14 - Unexpected processor status rejected", async () => {
  const { dependencies } = mocks();

  dependencies.run = async () => ({
    status: "unexpected",
    secret: "private-value",
  });

  await verify(
    await handler(request(), dependencies),
    503,
    "unavailable",
  );
});


test("RCE-A15 - Busy and deferred results are controlled", async () => {

  const { dependencies } = mocks();

  for (const status of [
    "busy",
    "deferred",
  ]) {

    dependencies.run = async () => ({
      status,
      token: "private-token",
      path: "private-image-path",
    });

    await verify(
      await handler(
        request(),
        dependencies,
      ),
      200,
      status,
    );

  }

});
