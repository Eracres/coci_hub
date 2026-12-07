import test from "node:test";

import assert from "node:assert/strict";

import {
  isValidRecipeCleanupSession,
  classifyRecipeImageResponse,
} from "../src/lib/recipe-image-cleanup/connection-contract.ts";

const NOW = Date.parse(
  "2026-12-07T21:00:00Z",
);

const WORKER =
  "11111111-1111-4111-8111-111111111111";

const SESSION =
  "22222222-2222-4222-8222-222222222222";

const OTHER =
  "33333333-3333-4333-8333-333333333333";

function session(overrides = {}, userId = WORKER) {

  const claims = {

    sub: WORKER,

    role: "cocihub_recipe_cleanup_worker",

    session_id: SESSION,

    exp: Math.floor(NOW / 1000) + 3600,

    ...overrides,

  };

  const payload = Buffer.from(
    JSON.stringify(claims),
  ).toString("base64url");

  return {
    user: {
      id: userId,
    },

    access_token:
      `header.${payload}.signature`,
  };

}

const NOT_FOUND = {
  statusCode: "404",
  error: "not_found",
  message: "Object not found",
};

function response(status, body) {

  return new Response(
    JSON.stringify(body),
    {
      status,
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

}

test("RCC-A01 - Dedicated worker session accepted", () => {

  assert.equal(
    isValidRecipeCleanupSession(
      session(),
      WORKER,
      NOW,
    ),
    true,
  );

});

test("RCC-A02 - Foreign identities and roles rejected", () => {

  for (const candidate of [

    session({
      sub: OTHER,
    }),

    session({
      role: "authenticated",
    }),

    session({
      role: "cocihub_image_reader",
    }),

    session({
      role: "cocihub_cleanup_worker",
    }),

    session({}, OTHER),

  ]) {

    assert.equal(
      isValidRecipeCleanupSession(
        candidate,
        WORKER,
        NOW,
      ),
      false,
    );

  }

});

test("RCC-A03 - Invalid or missing session identifiers rejected", () => {

  for (const candidate of [

    session({
      session_id: null,
    }),

    session({
      session_id: "invalid",
    }),

    session({
      session_id: undefined,
    }),

    null,

    {
      user: {
        id: WORKER,
      },
      access_token: "invalid",
    },

  ]) {

    assert.equal(
      isValidRecipeCleanupSession(
        candidate,
        WORKER,
        NOW,
      ),
      false,
    );

  }

});

test("RCC-A04 - Expired and insufficient JWT lifetime rejected", () => {

  for (const offset of [
    -1,
    0,
    359,
    360,
  ]) {

    assert.equal(
      isValidRecipeCleanupSession(
        session({
          exp:
            Math.floor(NOW / 1000) +
            offset,
        }),
        WORKER,
        NOW,
      ),
      false,
    );

  }

});

test("RCC-A05 - Successful Storage response means present", async () => {

  assert.equal(
    await classifyRecipeImageResponse(
      new Response(
        "synthetic image",
        {
          status: 200,
        },
      ),
    ),
    "present",
  );

});

test("RCC-A06 - Explicit object-not-found contract means absent", async () => {

  for (const status of [400, 404]) {

    assert.equal(
      await classifyRecipeImageResponse(
        response(
          status,
          NOT_FOUND,
        ),
      ),
      "absent",
    );

  }

  assert.equal(
    await classifyRecipeImageResponse(
      response(
        404,
        {
          ...NOT_FOUND,
          statusCode: 404,
          error: "Not Found",
        },
      ),
    ),
    "absent",
  );

});

test("RCC-A07 - Authorization and server errors never mean absent", async () => {

  for (const status of [
    401,
    403,
    429,
    500,
    503,
  ]) {

    assert.equal(
      await classifyRecipeImageResponse(
        response(
          status,
          NOT_FOUND,
        ),
      ),
      "unknown",
    );

  }

});

test("RCC-A08 - Ambiguous missing-object responses remain unknown", async () => {

  for (const body of [

    {},

    null,

    [],

    {
      message: "Object not found",
    },

    {
      ...NOT_FOUND,
      message: "Bucket not found",
    },

    {
      ...NOT_FOUND,
      error: "Unauthorized",
    },

    {
      ...NOT_FOUND,
      statusCode: "403",
    },

  ]) {

    assert.equal(
      await classifyRecipeImageResponse(
        response(400, body),
      ),
      "unknown",
    );

  }

  assert.equal(
    await classifyRecipeImageResponse(
      new Response(
        "invalid JSON",
        {
          status: 404,
        },
      ),
    ),
    "unknown",
  );

});
