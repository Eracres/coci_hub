import {
  createHash,
} from "node:crypto";


/* =========================================================
   DELIVERY PAYLOAD
   AUD-142.2.4.3
========================================================= */

export type EmailDeliveryPayload = {

  from: string;

  to: string;

  subject: string;

  text: string;

  html: string;

};


export type PreparedDeliveryPayload = {

  body: string;

  hash: string;

};


/* =========================================================
   PREPARE EXACT PROVIDER REQUEST
========================================================= */

export function prepareDeliveryPayload(

  input: EmailDeliveryPayload,

): PreparedDeliveryPayload {

  // Fixed property order ensures stable serialization.

  const body = JSON.stringify({

    from: input.from,

    to: input.to,

    subject: input.subject,

    text: input.text,

    html: input.html,

  });


  const hash = createHash("sha256")

    .update(body, "utf8")

    .digest("hex");


  return {

    body,

    hash,

  };

}