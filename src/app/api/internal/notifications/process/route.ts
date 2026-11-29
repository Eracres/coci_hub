import {
  handleNotificationWorkerRequest,
} from "@/lib/notifications/worker-endpoint";

import {
  createNotificationRepository,
} from "@/lib/notifications/repository";

import {
  createResendNotificationProvider,
} from "@/lib/notifications/resend-provider";

import {
  processNextNotification,
} from "@/lib/notifications/processor";


/* =========================================================
   ROUTE CONFIGURATION
========================================================= */

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const maxDuration = 60;


/* =========================================================
   TEMPORARY CUTOVER PROTECTION

   Keep disabled until the legacy notification
   mechanism has been removed.
========================================================= */

const OUTBOX_CUTOVER_READY = false;


/* =========================================================
   PROCESS ONE NOTIFICATION
========================================================= */

export async function POST(request: Request) {

  return handleNotificationWorkerRequest(

    request,

    {

      cutoverReady: OUTBOX_CUTOVER_READY,

      enabled:
        process.env.COCIHUB_NOTIFICATION_WORKER_ENABLED,

      secret:
        process.env.COCIHUB_NOTIFICATION_WORKER_SECRET,


      async run() {

        /* =================================================
           INITIALIZE TRUSTED REPOSITORY
        ================================================= */

        const repository =
          createNotificationRepository();


        /* =================================================
           VALIDATE PROVIDER CONFIGURATION

           Must succeed before claiming a notification.
        ================================================= */

        const provider =
          await createResendNotificationProvider(

            repository,

          );


        /* =================================================
           PROCESS NEXT AVAILABLE EVENT
        ================================================= */

        return processNextNotification({

          repository,

          provider,

        });

      },

    },

  );

}