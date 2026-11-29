import test from "node:test";

import assert from "node:assert/strict";

import {
  createHash,
} from "node:crypto";

import {
  prepareDeliveryPayload,
} from "../src/lib/notifications/delivery-payload.ts";


/* =========================================================
   TEST FIXTURE
========================================================= */

const payload = {

  from: "CociHub <noreply@example.test>",

  to: "chef@example.test",

  subject: "Receta aprobada",

  text: "Tu receta ya está publicada.",

  html: "<p>Tu receta ya está publicada.</p>",

};


/* =========================================================
   01 - VALID SHA-256
========================================================= */

test("01 - Payload produces valid SHA-256", () => {

  const result =
    prepareDeliveryPayload(payload);


  assert.match(
    result.hash,
    /^[a-f0-9]{64}$/,
  );

  assert.deepEqual(
    JSON.parse(result.body),
    payload,
  );

  assert.equal(

    result.hash,

    createHash("sha256")

      .update(result.body, "utf8")

      .digest("hex"),

  );

});


/* =========================================================
   02 - STABLE PAYLOAD
========================================================= */

test("02 - Identical payload produces identical hash", () => {

  const first =
    prepareDeliveryPayload(payload);

  const second =
    prepareDeliveryPayload({ ...payload });


  assert.equal(
    first.hash,
    second.hash,
  );

  assert.equal(
    first.body,
    second.body,
  );

});


/* =========================================================
   03 - PROPERTY ORDER
========================================================= */

test("03 - Input property order does not affect hash", () => {

  const reordered = {

    html: payload.html,

    text: payload.text,

    subject: payload.subject,

    to: payload.to,

    from: payload.from,

  };


  assert.deepEqual(

    prepareDeliveryPayload(payload),

    prepareDeliveryPayload(reordered),

  );

});


/* =========================================================
   04 - 08 - CHANGED CONTENT
========================================================= */

const changes = [

  ["from", "Another sender <other@example.test>"],

  ["to", "another-chef@example.test"],

  ["subject", "Another subject"],

  ["text", "Different plain text"],

  ["html", "<p>Different HTML</p>"],

];


for (const [index, [field, value]] of changes.entries()) {

  test(
    `${index + 4} - Changing ${field} changes payload hash`,
    () => {

      const original =
        prepareDeliveryPayload(payload);


      const changed =
        prepareDeliveryPayload({

          ...payload,

          [field]: value,

        });


      assert.notEqual(
        original.hash,
        changed.hash,
      );

    },
  );

}