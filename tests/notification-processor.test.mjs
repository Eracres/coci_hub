import test from "node:test";

import assert from "node:assert/strict";

import {
  processNextNotification,
} from "../src/lib/notifications/processor.ts";


/* =========================================================
   TEST FIXTURES
========================================================= */

const NOW = Date.parse(
  "2026-11-29T12:00:00Z",
);


const notification = {

  notification_id:
    "11111111-1111-4111-8111-111111111111",

  event_type: "recipe_approved",

  recipe_id:
    "22222222-2222-4222-8222-222222222222",

  author_id:
    "33333333-3333-4333-8333-333333333333",

  recipe_title: "Receta de auditoría",

  recipe_slug: "receta-de-auditoria",

  submission_type: null,

  review_notes: null,

  attempt_count: 1,

  lease_token:
    "44444444-4444-4444-8444-444444444444",

  lease_expires_at:
    new Date(NOW + 120_000).toISOString(),

};


const context = {

  notification_id:
    notification.notification_id,

  author_id:
    notification.author_id,

  author_email:
    "chef@example.test",

  author_display_name:
    "Chef de auditoría",

  author_username:
    "audit_chef",

};


/* =========================================================
   MOCK DEPENDENCIES
========================================================= */

function createMocks() {

  const calls = [];


  const repository = {

    async claim() {

      calls.push(["claim"]);

      return { ...notification };

    },


    async getContext(...args) {

      calls.push(["context", ...args]);

      return { ...context };

    },


    async complete(...args) {

      calls.push(["complete", ...args]);

    },


    async fail(...args) {

      calls.push(["fail", ...args]);

    },

  };


  const provider = {

    async deliver(input) {

      calls.push(["deliver", input]);

      return {

        status: "accepted",

        messageId: "fake-message-id",

      };

    },

  };


  return {

    calls,

    repository,

    provider,

    now: () => NOW,

  };

}


function operations(mocks) {

  return mocks.calls.map(
    (call) => call[0],
  );

}


/* =========================================================
   01 - EMPTY QUEUE
========================================================= */

test("01 - Empty queue returns idle", async () => {

  const mocks = createMocks();

  mocks.repository.claim = async () => null;


  const result =
    await processNextNotification(mocks);


  assert.deepEqual(result, {

    status: "idle",

  });

  assert.equal(
    mocks.calls.length,
    0,
  );

});


/* =========================================================
   02 - SUCCESSFUL DELIVERY
========================================================= */

test("02 - Successful delivery completes notification", async () => {

  const mocks = createMocks();


  const result =
    await processNextNotification(mocks);


  assert.equal(result.status, "sent");

  assert.deepEqual(operations(mocks), [

    "claim",

    "context",

    "deliver",

    "complete",

  ]);


  assert.deepEqual(mocks.calls.at(-1), [

    "complete",

    notification.notification_id,

    notification.lease_token,

    "fake-message-id",

  ]);

});


/* =========================================================
   03 - STABLE IDEMPOTENCY KEY
========================================================= */

test("03 - Idempotency key remains stable between attempts", async () => {

  const first = createMocks();

  const second = createMocks();


  second.repository.claim = async () => ({

    ...notification,

    attempt_count: 2,

    lease_token:
      "55555555-5555-4555-8555-555555555555",

  });


  await processNextNotification(first);

  await processNextNotification(second);


  const firstDelivery = first.calls.find(
    (call) => call[0] === "deliver",
  )[1];


  const secondDelivery = second.calls.find(
    (call) => call[0] === "deliver",
  )[1];


  assert.equal(

    firstDelivery.idempotencyKey,

    `cocihub-recipe-${notification.notification_id}`,

  );


  assert.equal(

    firstDelivery.idempotencyKey,

    secondDelivery.idempotencyKey,

  );

});


/* =========================================================
   04 - TEMPORARY PROVIDER ERROR
========================================================= */

test("04 - Temporary provider error requests retry", async () => {

  const mocks = createMocks();


  mocks.provider.deliver = async () => ({

    status: "rejected",

    retryable: true,

  });


  const result =
    await processNextNotification(mocks);


  assert.equal(
    result.status,
    "failure_recorded",
  );

  assert.equal(result.retryable, true);

  assert.deepEqual(mocks.calls.at(-1), [

    "fail",

    notification.notification_id,

    notification.lease_token,

    "provider_temporary",

    true,

  ]);

});


/* =========================================================
   05 - PERMANENT PROVIDER ERROR
========================================================= */

test("05 - Permanent provider error does not request retry", async () => {

  const mocks = createMocks();


  mocks.provider.deliver = async () => ({

    status: "rejected",

    retryable: false,

  });


  const result =
    await processNextNotification(mocks);


  assert.equal(
    result.status,
    "failure_recorded",
  );

  assert.equal(result.retryable, false);

  assert.equal(
    result.errorCode,
    "provider_permanent",
  );

  assert.equal(
    mocks.calls.at(-1)[4],
    false,
  );

});


/* =========================================================
   06 - UNKNOWN DELIVERY RESULT
========================================================= */

test("06 - Unknown delivery result is retryable", async () => {

  const mocks = createMocks();


  mocks.provider.deliver = async () => {

    throw new Error(
      "Simulated connection failure",
    );

  };


  const result =
    await processNextNotification(mocks);


  assert.equal(
    result.status,
    "failure_recorded",
  );

  assert.equal(
    result.errorCode,
    "provider_unknown",
  );

  assert.equal(
    result.retryable,
    true,
  );

});


/* =========================================================
   07 - MISSING AUTHOR EMAIL
========================================================= */

test("07 - Missing author email prevents delivery", async () => {

  const mocks = createMocks();


  mocks.repository.getContext = async () => ({

    ...context,

    author_email: null,

  });


  const result =
    await processNextNotification(mocks);


  assert.equal(
    result.errorCode,
    "recipient_missing",
  );

  assert.equal(result.retryable, false);

  assert.ok(
    !operations(mocks).includes("deliver"),
  );

});


/* =========================================================
   08 - ADMIN NOTIFICATION
========================================================= */

test("08 - Admin notification does not require author email", async () => {

  const mocks = createMocks();


  mocks.repository.claim = async () => ({

    ...notification,

    event_type: "recipe_submitted",

    submission_type: "new",

  });


  mocks.repository.getContext = async () => ({

    ...context,

    author_email: null,

  });


  const result =
    await processNextNotification(mocks);


  assert.equal(
    result.status,
    "sent",
  );

});


/* =========================================================
   09 - EXPIRED LEASE
========================================================= */

test("09 - Expired lease prevents delivery", async () => {

  const mocks = createMocks();


  mocks.repository.claim = async () => ({

    ...notification,

    lease_expires_at:
      new Date(NOW - 1).toISOString(),

  });


  const result =
    await processNextNotification(mocks);


  assert.equal(

    result.status,

    "reservation_expired",

  );

  assert.equal(mocks.calls.length, 0);

});


/* =========================================================
   10 - INSUFFICIENT LEASE TIME
========================================================= */

test("10 - Insufficient lease time requests retry", async () => {

  const mocks = createMocks();


  mocks.repository.claim = async () => ({

    ...notification,

    lease_expires_at:
      new Date(NOW + 10_000).toISOString(),

  });


  const result =
    await processNextNotification(mocks);


  assert.equal(
    result.errorCode,
    "lease_too_short",
  );

  assert.equal(
    result.retryable,
    true,
  );

  assert.ok(
    !operations(mocks).includes("deliver"),
  );

});


/* =========================================================
   11 - CONTEXT ERROR
========================================================= */

test("11 - Context failure prevents delivery", async () => {

  const mocks = createMocks();


  mocks.repository.getContext = async () => {

    throw new Error(
      "Simulated database failure",
    );

  };


  const result =
    await processNextNotification(mocks);


  assert.equal(
    result.status,
    "storage_error",
  );

  assert.equal(result.phase, "context");

  assert.ok(
    !operations(mocks).includes("deliver"),
  );

});


/* =========================================================
   12 - COMPLETION ERROR
========================================================= */

test("12 - Completion error does not explicitly reschedule delivery", async () => {

  const mocks = createMocks();


  mocks.repository.complete = async () => {

    throw new Error(
      "Simulated confirmation failure",
    );

  };


  const result =
    await processNextNotification(mocks);


  assert.equal(
    result.status,
    "storage_error",
  );

  assert.equal(result.phase, "complete");

  assert.ok(
    operations(mocks).includes("deliver"),
  );

  assert.ok(
    !operations(mocks).includes("fail"),
  );

});


/* =========================================================
   13 - INVALID PROVIDER RESPONSE
========================================================= */

test("13 - Invalid provider message ID is rejected", async () => {

  const mocks = createMocks();


  mocks.provider.deliver = async () => ({

    status: "accepted",

    messageId: "   ",

  });


  const result =
    await processNextNotification(mocks);


  assert.equal(

    result.errorCode,

    "invalid_provider_response",

  );

  assert.equal(result.retryable, true);

  assert.ok(
    !operations(mocks).includes("complete"),
  );

});


/* =========================================================
   14 - CLAIM FAILURE
========================================================= */

test("14 - Claim failure returns controlled storage error", async () => {

  const mocks = createMocks();


  mocks.repository.claim = async () => {

    throw new Error(
      "Simulated claim failure",
    );

  };


  const result =
    await processNextNotification(mocks);


  assert.deepEqual(result, {

    status: "storage_error",

    phase: "claim",

  });

  assert.equal(
    mocks.calls.length,
    0,
  );

});


/* =========================================================
   15 - FAILURE REGISTRATION ERROR
========================================================= */

test("15 - Failure registration error is handled safely", async () => {

  const mocks = createMocks();


  mocks.provider.deliver = async () => ({

    status: "rejected",

    retryable: true,

  });


  mocks.repository.fail = async () => {

    throw new Error(
      "Simulated retry registration failure",
    );

  };


  const result =
    await processNextNotification(mocks);


  assert.equal(
    result.status,
    "storage_error",
  );

  assert.equal(result.phase, "fail");

});


/* =========================================================
   16 - CONTEXT IDENTITY MISMATCH
========================================================= */

test("16 - Context identity mismatch prevents delivery", async () => {

  const mocks = createMocks();


  mocks.repository.getContext = async () => ({

    ...context,

    author_id: "unexpected-author",

  });


  const result =
    await processNextNotification(mocks);


  assert.equal(
    result.status,
    "storage_error",
  );

  assert.equal(result.phase, "context");

  assert.ok(
    !operations(mocks).includes("deliver"),
  );

});