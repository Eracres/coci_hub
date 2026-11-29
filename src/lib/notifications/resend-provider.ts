import "server-only";

import {
  getAppOrigin,
} from "@/lib/auth/email-confirmation";

import {
  getTransactionalEmailSender,
} from "@/lib/email/resend";

import {
  buildRecipeSubmittedToAdminNotification,
  buildRecipeReturnedToAuthorNotification,
  buildRecipeApprovedToAuthorNotification,
} from "@/lib/email/recipe-notifications";

import {
  prepareDeliveryPayload,
} from "@/lib/notifications/delivery-payload";

import type {
  EmailDeliveryPayload,
} from "@/lib/notifications/delivery-payload";

import {
  deliverWithResend,
} from "@/lib/notifications/resend-transport";

import type {
  NotificationProvider,
} from "@/lib/notifications/processor";

import type {
  NotificationPayloadRepository,
} from "@/lib/notifications/repository";


/* =========================================================
   RESEND NOTIFICATION PROVIDER
========================================================= */

export async function createResendNotificationProvider(

  repository: Pick<
    NotificationPayloadRepository,
    "preparePayload"
  >,

): Promise<NotificationProvider> {

  /* =======================================================
     VALIDATE CONFIGURATION BEFORE PROCESSING
  ======================================================= */

  const apiKey =
    process.env.RESEND_API_KEY?.trim();


  if (!apiKey) {

    throw new Error(
      "RESEND_API_KEY is not configured.",
    );

  }


  if (!process.env.COCIHUB_ADMIN_EMAIL?.trim()) {

    throw new Error(
      "COCIHUB_ADMIN_EMAIL is not configured.",
    );

  }


  const from =
    getTransactionalEmailSender();


  const origin =
    await getAppOrigin();


  /* =======================================================
     PROVIDER IMPLEMENTATION
  ======================================================= */

  return {

    async deliver({

      notification,

      context,

      idempotencyKey,

    }) {

      const authorDisplayName =

        context.author_display_name?.trim()

        || context.author_username?.trim()

        || "Cocinero de CociHub";


      const authorEmail =
        context.author_email?.trim();


      const recipeId =
        encodeURIComponent(
          notification.recipe_id,
        );


      const recipeSlug =
        encodeURIComponent(
          notification.recipe_slug,
        );


      let email: Omit<
        EmailDeliveryPayload,
        "from"
      >;


      /* ===================================================
         RECIPE SUBMITTED
      =================================================== */

      switch (notification.event_type) {

        case "recipe_submitted": {

          if (!notification.submission_type) {

            throw new Error(
              "Invalid submission notification.",
            );

          }


          email =
            buildRecipeSubmittedToAdminNotification({

              recipeId: notification.recipe_id,

              recipeTitle: notification.recipe_title,

              authorDisplayName,

              authorUsername: context.author_username,

              adminRecipeUrl:
                `${origin}/admin/recipes/${recipeId}/edit`,

              submissionType:
                notification.submission_type,

            });

          break;

        }


        /* =================================================
           RECIPE RETURNED
        ================================================= */

        case "recipe_returned": {

          if (

            !authorEmail

            || !notification.review_notes

          ) {

            throw new Error(
              "Invalid returned recipe notification.",
            );

          }


          email =
            buildRecipeReturnedToAuthorNotification({

              authorEmail,

              authorDisplayName,

              recipeTitle: notification.recipe_title,

              reviewNotes: notification.review_notes,

              editRecipeUrl:
                `${origin}/mi-cocihub/recetas/${recipeId}/editar`,

            });

          break;

        }


        /* =================================================
           RECIPE APPROVED
        ================================================= */

        case "recipe_approved": {

          if (!authorEmail) {

            throw new Error(
              "Invalid approved recipe notification.",
            );

          }


          email =
            buildRecipeApprovedToAuthorNotification({

              authorEmail,

              authorDisplayName,

              recipeTitle: notification.recipe_title,

              publicRecipeUrl:
                `${origin}/recipes/${recipeSlug}`,

            });

          break;

        }

        default:

          throw new Error(
            "Unsupported notification event.",
          );

      }


      /* ===================================================
         PREPARE EXACT EMAIL REQUEST
      =================================================== */

      const payload =
        prepareDeliveryPayload({

          from,

          ...email,

        });


      /* ===================================================
         VERIFY HASH AND DELIVER
      =================================================== */

      return deliverWithResend({

        apiKey,

        idempotencyKey,

        payload,

        leaseExpiresAt:
          notification.lease_expires_at,

        prepare: (hash) =>

          repository.preparePayload(

            notification.notification_id,

            notification.lease_token,

            hash,

          ),

      });

    },

  };

}