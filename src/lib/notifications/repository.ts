import "server-only";

import { z } from "zod";

import {
  createNotificationWorkerClient,
} from "@/lib/supabase/notification-worker";

import type {
  NotificationRepository,
} from "@/lib/notifications/processor";


/* =========================================================
   RPC RESPONSE VALIDATION
========================================================= */

const claimedNotificationSchema = z.object({

  notification_id: z.string().uuid(),

  event_type: z.enum([
    "recipe_submitted",
    "recipe_returned",
    "recipe_approved",
  ]),

  recipe_id: z.string().uuid(),

  author_id: z.string().uuid(),

  recipe_title: z.string(),

  recipe_slug: z.string(),

  submission_type: z.enum([
    "new",
    "resubmission",
  ]).nullable(),

  review_notes: z.string().nullable(),

  attempt_count: z.number().int().min(1).max(5),

  lease_token: z.string().uuid(),

  lease_expires_at: z.string().refine(
    (value) => Number.isFinite(Date.parse(value)),
  ),

}).refine(

  (notification) => {

    if (
      notification.event_type === "recipe_submitted"
    ) {

      return (

        notification.submission_type !== null

        && notification.review_notes === null

      );

    }


    if (
      notification.event_type === "recipe_returned"
    ) {

      return (

        notification.submission_type === null

        && notification.review_notes !== null

        && notification.review_notes.trim().length > 0

      );

    }


    return (

      notification.submission_type === null

      && notification.review_notes === null

    );

  },

);


const deliveryContextSchema = z.object({

  notification_id: z.string().uuid(),

  author_id: z.string().uuid(),

  author_email: z.string().nullable(),

  author_display_name: z.string().nullable(),

  author_username: z.string().nullable(),

});


/* =========================================================
   SUPABASE NOTIFICATION REPOSITORY
========================================================= */

export type NotificationPayloadRepository =
  NotificationRepository & {

    preparePayload(
      notificationId: string,
      leaseToken: string,
      payloadHash: string,
    ): Promise<boolean>;

  };


export function createNotificationRepository():

  NotificationPayloadRepository {

  const supabase =
    createNotificationWorkerClient();


  return {


    /* =====================================================
       CLAIM
    ===================================================== */

    async claim() {

      const {

        data,

        error,

      } = await supabase

        .rpc("claim_recipe_notification")

        .maybeSingle();


      if (error) {

        throw new Error(
          "Could not claim notification.",
        );

      }


      if (data === null) {

        return null;

      }


      return claimedNotificationSchema.parse(data);

    },


    /* =====================================================
       DELIVERY CONTEXT
    ===================================================== */

    async getContext(

      notificationId,

      leaseToken,

    ) {

      const {

        data,

        error,

      } = await supabase

        .rpc(

          "get_notification_delivery_context",

          {

            p_notification_id: notificationId,

            p_lease_token: leaseToken,

          },

        )

        .single();


      if (error || !data) {

        throw new Error(
          "Could not load notification context.",
        );

      }


      return deliveryContextSchema.parse(data);

    },


    /* =====================================================
       COMPLETE
    ===================================================== */

    async preparePayload(
      notificationId,
      leaseToken,
      payloadHash,
    ) {

      const { data, error } = await supabase.rpc(
        "prepare_notification_payload",
        {
          p_notification_id: notificationId,
          p_lease_token: leaseToken,
          p_payload_hash: payloadHash,
        },
      );

      if (error || typeof data !== "boolean") {

        throw new Error(
          "Could not prepare notification payload.",
        );

      }

      return data;

    },


    async complete(

      notificationId,

      leaseToken,

      providerMessageId,

    ) {

      const { error } = await supabase.rpc(

        "complete_recipe_notification",

        {

          p_notification_id: notificationId,

          p_lease_token: leaseToken,

          p_provider_message_id: providerMessageId,

        },

      );


      if (error) {

        throw new Error(
          "Could not complete notification.",
        );

      }

    },


    /* =====================================================
       FAIL
    ===================================================== */

    async fail(

      notificationId,

      leaseToken,

      errorCode,

      retryable,

    ) {

      const { error } = await supabase.rpc(

        "fail_recipe_notification",

        {

          p_notification_id: notificationId,

          p_lease_token: leaseToken,

          p_error_code: errorCode,

          p_retryable: retryable,

        },

      );


      if (error) {

        throw new Error(
          "Could not register notification failure.",
        );

      }

    },

  };

}