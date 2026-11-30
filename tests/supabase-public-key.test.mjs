import test from "node:test";

import assert from "node:assert/strict";

import {
  assertPublicSupabaseKey,
} from "../src/lib/supabase/public-key.ts";


/* =========================================================
   AUD-143.3.1
   All credentials used here are simulated.
========================================================= */


test("01 - Modern publishable key accepted", () => {

  assert.doesNotThrow(() => {

    assertPublicSupabaseKey(
      "sb_publishable_simulated-test_key",
    );

  });

});


test("02 - Secret key rejected", () => {

  assert.throws(() => {

    assertPublicSupabaseKey(
      "sb_secret_simulated-test-key",
    );

  }, /Privileged Supabase key/);

});


test("03 - Legacy service role JWT rejected", () => {

  const payload = Buffer.from(
    JSON.stringify({
      role: "service_role",
    }),
  ).toString("base64url");

  assert.throws(() => {

    assertPublicSupabaseKey(
      `header.${payload}.signature`,
    );

  }, /Invalid public Supabase key/);

});


test("04 - Legacy anonymous JWT rejected", () => {

  const payload = Buffer.from(
    JSON.stringify({
      role: "anon",
    }),
  ).toString("base64url");

  assert.throws(() => {

    assertPublicSupabaseKey(
      `header.${payload}.signature`,
    );

  }, /Invalid public Supabase key/);

});


test("05 - Missing key rejected", () => {

  assert.throws(() => {

    assertPublicSupabaseKey(undefined);

  }, /Missing public Supabase key/);

});


test("06 - Empty or blank key rejected", () => {

  for (const key of ["", "   ", "\n"]) {

    assert.throws(() => {

      assertPublicSupabaseKey(key);

    }, /Missing public Supabase key/);

  }

});


test("07 - Malformed publishable key rejected", () => {

  for (const key of [

    "sb_publishable_",

    "sb_publishable_invalid.key",

    " sb_publishable_test",

    "sb_publishable_test\n",

    "unknown-key",

  ]) {

    assert.throws(() => {

      assertPublicSupabaseKey(key);

    }, /Invalid public Supabase key/);

  }

});


test("08 - Credentials never included in errors", () => {

  const credential =
    "sb_secret_simulated-confidential-value";

  assert.throws(

    () => assertPublicSupabaseKey(credential),

    (error) => {

      assert.equal(
        error.message.includes(credential),
        false,
      );

      return true;

    },

  );

});


test("09 - Non-string values rejected", () => {

  for (const value of [

    null,

    123,

    true,

    {},

    [],

  ]) {

    assert.throws(() => {

      assertPublicSupabaseKey(value);

    });

  }

});