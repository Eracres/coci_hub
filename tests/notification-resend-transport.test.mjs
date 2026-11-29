import test from "node:test";

import assert from "node:assert/strict";

import {
  deliverWithResend,
} from "../src/lib/notifications/resend-transport.ts";

import {
  prepareDeliveryPayload,
} from "../src/lib/notifications/delivery-payload.ts";


/* =========================================================
   FIXTURES
========================================================= */

const NOW = Date.parse(
  "2026-11-29T12:00:00Z",
);

const payload = prepareDeliveryPayload({

  from: "CociHub <noreply@example.test>",

  to: "chef@example.test",

  subject: "Receta aprobada",

  text: "Tu receta ha sido publicada.",

  html: "<p>Tu receta ha sido publicada.</p>",

});


function createMocks() {

  const calls = [];


  const input = {

    apiKey: "fake-test-key",

    idempotencyKey:
      "cocihub-recipe-audit-event",

    payload,

    leaseExpiresAt:
      new Date(NOW + 120_000).toISOString(),

    now: () => NOW,

    async prepare(hash) {

      calls.push(["prepare", hash]);

      return true;

    },

    async fetcher(url, options) {

      calls.push(["fetch", url, options]);

      return new Response(

        JSON.stringify({

          id: "fake-provider-id",

        }),

        {
          status: 200,
        },

      );

    },

  };


  return {
    input,
    calls,
  };

}


/* =========================================================
   01 - EXACT REQUEST AND ACCEPTANCE
========================================================= */

test("01 - Exact payload and idempotency header", async () => {

  const { input, calls } = createMocks();

  const result =
    await deliverWithResend(input);


  assert.deepEqual(result, {

    status: "accepted",

    messageId: "fake-provider-id",

  });


  assert.deepEqual(
    calls[0],
    ["prepare", payload.hash],
  );


  const [, url, options] = calls[1];


  assert.equal(
    url,
    "https://api.resend.com/emails",
  );

  assert.equal(options.method, "POST");

  assert.equal(options.body, payload.body);

  assert.equal(

    options.headers["Idempotency-Key"],

    input.idempotencyKey,

  );

  assert.equal(options.redirect, "error");

  assert.ok(options.signal instanceof AbortSignal);

});


/* =========================================================
   02 - CHANGED PAYLOAD
========================================================= */

test("02 - Changed payload blocks external request", async () => {

  const { input, calls } = createMocks();

  input.prepare = async () => false;


  const result =
    await deliverWithResend(input);


  assert.equal(
    result.errorCode,
    "payload_changed",
  );

  assert.equal(result.retryable, false);

  assert.equal(calls.length, 0);

});


/* =========================================================
   03 - DATABASE PREPARATION FAILURE
========================================================= */

test("03 - Preparation failure prevents delivery", async () => {

  const { input, calls } = createMocks();

  input.prepare = async () => {

    throw new Error(
      "Simulated database error",
    );

  };


  const result =
    await deliverWithResend(input);


  assert.equal(
    result.errorCode,
    "payload_prepare_failed",
  );

  assert.equal(result.retryable, true);

  assert.equal(calls.length, 0);

});


/* =========================================================
   04 - INSUFFICIENT LEASE
========================================================= */

test("04 - Short lease prevents preparation and delivery", async () => {

  const { input, calls } = createMocks();

  input.leaseExpiresAt =
    new Date(NOW + 10_000).toISOString();


  const result =
    await deliverWithResend(input);


  assert.equal(
    result.errorCode,
    "lease_too_short",
  );

  assert.equal(result.retryable, true);

  assert.equal(calls.length, 0);

});


/* =========================================================
   05 - LEASE TIME CONSUMED BY PREPARATION
========================================================= */

test("05 - Lease is checked again after preparation", async () => {

  const { input, calls } = createMocks();

  let currentTime = NOW;

  input.now = () => currentTime;


  input.prepare = async () => {

    currentTime += 110_000;

    return true;

  };


  const result =
    await deliverWithResend(input);


  assert.equal(
    result.errorCode,
    "lease_too_short",
  );

  assert.equal(calls.length, 0);

});


/* =========================================================
   06 - INVALID IDEMPOTENCY REQUEST
========================================================= */

test("06 - Different provider payload is permanent failure", async () => {

  const { input } = createMocks();


  input.fetcher = async () => new Response(

    JSON.stringify({

      name: "invalid_idempotent_request",

    }),

    { status: 409 },

  );


  const result =
    await deliverWithResend(input);


  assert.equal(

    result.errorCode,

    "provider_idempotency_conflict",

  );

  assert.equal(result.retryable, false);

});


/* =========================================================
   07 - CONCURRENT IDEMPOTENT REQUEST
========================================================= */

test("07 - Concurrent provider request is retryable", async () => {

  const { input } = createMocks();


  input.fetcher = async () => new Response(

    JSON.stringify({

      name: "concurrent_idempotent_requests",

    }),

    { status: 409 },

  );


  const result =
    await deliverWithResend(input);


  assert.equal(result.status, "rejected");

  assert.equal(result.retryable, true);

});


/* =========================================================
   08 - 10 - HTTP ERROR CLASSIFICATION
========================================================= */

for (const [number, status, retryable] of [

  [8, 429, true],

  [9, 500, true],

  [10, 400, false],

]) {

  test(
    `${number} - HTTP ${status} classification`,
    async () => {

      const { input } = createMocks();


      input.fetcher = async () =>
        new Response(
          "{}",
          { status },
        );


      const result =
        await deliverWithResend(input);


      assert.equal(
        result.status,
        "rejected",
      );

      assert.equal(
        result.retryable,
        retryable,
      );

    },
  );

}


/* =========================================================
   11 - NETWORK FAILURE
========================================================= */

test("11 - Network failure has unknown delivery result", async () => {

  const { input } = createMocks();


  input.fetcher = async () => {

    throw new Error(
      "Simulated network failure",
    );

  };


  const result =
    await deliverWithResend(input);


  assert.equal(
    result.errorCode,
    "provider_unknown",
  );

  assert.equal(result.retryable, true);

});


/* =========================================================
   12 - INCOMPLETE SUCCESS RESPONSE
========================================================= */

test("12 - Missing provider ID is retryable", async () => {

  const { input } = createMocks();


  input.fetcher = async () =>
    new Response(
      "{}",
      { status: 200 },
    );


  const result =
    await deliverWithResend(input);


  assert.equal(
    result.errorCode,
    "provider_unknown",
  );

  assert.equal(result.retryable, true);

});