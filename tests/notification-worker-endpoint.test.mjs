import test from "node:test";

import assert from "node:assert/strict";

import {
  handleNotificationWorkerRequest,
} from "../src/lib/notifications/worker-endpoint.ts";


/* =========================================================
   TEST FIXTURES
========================================================= */

const SECRET = "a".repeat(64);

const INVALID_SECRET = "b".repeat(64);

const URL =
  "https://cocihub.example.test/api/internal/notifications/process";


function createMocks() {

  const calls = [];

  const dependencies = {

    cutoverReady: true,

    enabled: "true",

    secret: SECRET,

    async run() {

      calls.push("run");

      return { status: "idle" };

    },

  };

  return {
    dependencies,
    calls,
  };

}


function createRequest(
  authorization = `Bearer ${SECRET}`,
  method = "POST",
) {

  return new Request(URL, {

    method,

    headers: authorization === null

      ? {}

      : { Authorization: authorization },

  });

}


/* =========================================================
   01 - CUTOVER PROTECTION
========================================================= */

test("01 - Cutover protection prevents activation", async () => {

  const { dependencies, calls } = createMocks();

  dependencies.cutoverReady = false;

  const response =
    await handleNotificationWorkerRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 404);

  assert.equal(calls.length, 0);

});


/* =========================================================
   02 - WORKER DISABLED
========================================================= */

test("02 - Worker disabled by default", async () => {

  const { dependencies, calls } = createMocks();

  dependencies.enabled = undefined;

  const response =
    await handleNotificationWorkerRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 404);

  assert.equal(calls.length, 0);

});


/* =========================================================
   03 - METHOD RESTRICTION
========================================================= */

test("03 - GET requests are rejected", async () => {

  const { dependencies, calls } = createMocks();

  const response =
    await handleNotificationWorkerRequest(

      createRequest(null, "GET"),

      dependencies,

    );

  assert.equal(response.status, 405);

  assert.equal(response.headers.get("allow"), "POST");

  assert.equal(calls.length, 0);

});


/* =========================================================
   04 - MISSING SECRET
========================================================= */

test("04 - Missing secret prevents processing", async () => {

  const { dependencies, calls } = createMocks();

  dependencies.secret = undefined;

  const response =
    await handleNotificationWorkerRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 503);

  assert.equal(calls.length, 0);

});


/* =========================================================
   05 - INVALID SECRET CONFIGURATION
========================================================= */

test("05 - Invalid secret configuration is rejected", async () => {

  const { dependencies, calls } = createMocks();

  dependencies.secret = "short-secret";

  const response =
    await handleNotificationWorkerRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 503);

  assert.equal(calls.length, 0);

});


/* =========================================================
   06 - MISSING AUTHORIZATION
========================================================= */

test("06 - Missing authorization is rejected", async () => {

  const { dependencies, calls } = createMocks();

  const response =
    await handleNotificationWorkerRequest(

      createRequest(null),

      dependencies,

    );

  assert.equal(response.status, 401);

  assert.equal(calls.length, 0);

});


/* =========================================================
   07 - INCORRECT AUTHORIZATION
========================================================= */

test("07 - Incorrect secret is rejected", async () => {

  const { dependencies, calls } = createMocks();

  const response =
    await handleNotificationWorkerRequest(

      createRequest(`Bearer ${INVALID_SECRET}`),

      dependencies,

    );

  assert.equal(response.status, 401);

  assert.equal(calls.length, 0);

});


/* =========================================================
   08 - MALFORMED AUTHORIZATION
========================================================= */

test("08 - Malformed authorization is rejected", async () => {

  const { dependencies, calls } = createMocks();

  for (const authorization of [

    `Basic ${SECRET}`,

    "Bearer short",

    `Bearer ${SECRET}, Bearer ${SECRET}`,

  ]) {

    const response =
      await handleNotificationWorkerRequest(

        createRequest(authorization),

        dependencies,

      );

    assert.equal(response.status, 401);

  }

  assert.equal(calls.length, 0);

});


/* =========================================================
   09 - AUTHORIZED REQUEST
========================================================= */

test("09 - Authorized request processes one event", async () => {

  const { dependencies, calls } = createMocks();

  const response =
    await handleNotificationWorkerRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 200);

  assert.deepEqual(await response.json(), {

    status: "idle",

  });

  assert.deepEqual(calls, ["run"]);

  assert.equal(

    response.headers.get("cache-control"),

    "no-store",

  );

});


/* =========================================================
   10 - SUCCESSFUL DELIVERY
========================================================= */

test("10 - Successful delivery hides internal identifiers", async () => {

  const { dependencies } = createMocks();

  dependencies.run = async () => ({

    status: "sent",

    notificationId: "private-notification-id",

  });

  const response =
    await handleNotificationWorkerRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 200);

  assert.deepEqual(await response.json(), {

    status: "sent",

  });

});


/* =========================================================
   11 - RECORDED DELIVERY FAILURE
========================================================= */

test("11 - Recorded failure returns controlled status", async () => {

  const { dependencies } = createMocks();

  dependencies.run = async () => ({

    status: "failure_recorded",

    notificationId: "private-notification-id",

    errorCode: "provider_temporary",

    retryable: true,

  });

  const response =
    await handleNotificationWorkerRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 200);

  assert.deepEqual(await response.json(), {

    status: "failure_recorded",

  });

});


/* =========================================================
   12 - STORAGE AND RESERVATION ERRORS
========================================================= */

test("12 - Storage and reservation errors return 503", async () => {

  const { dependencies } = createMocks();

  for (const status of [

    "storage_error",

    "reservation_expired",

  ]) {

    dependencies.run = async () => ({

      status,

      notificationId: "private-notification-id",

      phase: "complete",

    });

    const response =
      await handleNotificationWorkerRequest(

        createRequest(),

        dependencies,

      );

    assert.equal(response.status, 503);

    assert.deepEqual(await response.json(), {

      status,

    });

  }

});


/* =========================================================
   13 - UNEXPECTED CONFIGURATION FAILURE
========================================================= */

test("13 - Unexpected errors never leak sensitive data", async () => {

  const { dependencies } = createMocks();

  dependencies.run = async () => {

    throw new Error(
      "Simulated error containing private credentials",
    );

  };

  const response =
    await handleNotificationWorkerRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 503);

  assert.deepEqual(await response.json(), {

    status: "unavailable",

  });

});