/* =========================================================
   CociHub - TEST recipe image cleanup scheduler
   No direct database or Storage access.
========================================================= */

import {
  setTimeout as delay,
} from "node:timers/promises";

import {
  pathToFileURL,
} from "node:url";

import {
  resolve,
} from "node:path";

const TEST_PROJECT_URL =
  "https://vvceibaxtpljppibrwyk.supabase.co";

const ENDPOINT =
  "http://127.0.0.1:3000/api/internal/recipe-cleanup/process";

const INTERVAL_MS = 60_000;

const REQUEST_TIMEOUT_MS = 65_000;

const SECRET_PATTERN =
  /^[a-f0-9]{64}$/;

const ACCEPTED_STATUS = new Set([
  "idle",
  "busy",
  "deferred",
  "completed",
  "failure_recorded",
]);

const STOP_STATUS = new Set([
  "disabled",
  "unauthorized",
  "configuration_invalid",
]);

export async function runScheduledRecipeCleanup({
  secret,
  fetchImpl = fetch,
  signal,
}) {

  if (
    typeof secret !== "string" ||
    secret.length !== 64 ||
    !SECRET_PATTERN.test(secret)
  ) {
    return "configuration_invalid";
  }

  try {

    const timeout =
      AbortSignal.timeout(
        REQUEST_TIMEOUT_MS,
      );

    const response = await fetchImpl(
      ENDPOINT,
      {
        method: "POST",

        headers: {
          Authorization:
            `Bearer ${secret}`,
        },

        cache: "no-store",

        redirect: "error",

        signal: signal
          ? AbortSignal.any([
              signal,
              timeout,
            ])
          : timeout,
      },
    );

    if (response.redirected) {

      await response.body?.cancel();

      return "unavailable";

    }

    if (response.status === 404) {

      await response.body?.cancel();

      return "disabled";

    }

    if (
      response.status === 401 ||
      response.status === 403
    ) {

      await response.body?.cancel();

      return "unauthorized";

    }

    if (response.status !== 200) {

      await response.body?.cancel();

      return "unavailable";

    }

    const result =
      await response.json();

    if (
      typeof result !== "object" ||
      result === null ||
      !ACCEPTED_STATUS.has(result.status)
    ) {

      return "unavailable";

    }

    // Never return private response fields.

    return result.status;

  } catch {

    return "unavailable";

  }

}

export function isTestSchedulerEnabled(env) {

  return (

    env.COCIHUB_RECIPE_IMAGE_CLEANUP_SCHEDULER_ENABLED
      === "true"

    && (
      env.NEXT_PUBLIC_SUPABASE_URL === TEST_PROJECT_URL

      || env.NEXT_PUBLIC_SUPABASE_URL ===
         `${TEST_PROJECT_URL}/`
    )

  );

}

async function main() {

  if (!isTestSchedulerEnabled(process.env)) {

    console.log(
      "[CociHub] TEST scheduler disabled.",
    );

    return;

  }

  const secret =
    process.env.COCIHUB_RECIPE_IMAGE_CLEANUP_SECRET;

  if (
    typeof secret !== "string" ||
    secret.length !== 64 ||
    !SECRET_PATTERN.test(secret)
  ) {

    console.error(
      "[CociHub] Scheduler configuration unavailable.",
    );

    process.exitCode = 1;

    return;

  }

  const controller =
    new AbortController();

  const stop = () =>
    controller.abort();

  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  try {

    while (!controller.signal.aborted) {

      // Wait for each request before scheduling the next.
      // No overlapping executions in this process.

      const status =
        await runScheduledRecipeCleanup({
          secret,
          signal: controller.signal,
        });

      if (controller.signal.aborted) {
        break;
      }

      console.log(
        `[${new Date().toISOString()}] ${status}`,
      );

      if (STOP_STATUS.has(status)) {

        if (status !== "disabled") {
          process.exitCode = 1;
        }

        break;

      }

      try {

        await delay(
          INTERVAL_MS,
          undefined,
          {
            signal: controller.signal,
          },
        );

      } catch (error) {

        if (!controller.signal.aborted) {
          throw error;
        }

      }

    }

  } finally {

    process.removeListener(
      "SIGINT",
      stop,
    );

    process.removeListener(
      "SIGTERM",
      stop,
    );

  }

}

if (
  process.argv[1] &&
  import.meta.url ===
    pathToFileURL(
      resolve(process.argv[1]),
    ).href
) {

  main().catch(() => {

    console.error(
      "[CociHub] Scheduler execution unavailable.",
    );

    process.exitCode = 1;

  });

}
