export type HttpProbe = {
  status: "ok" | "unexpected" | "unavailable";
  code: number | null;
  ms: number | null;
};
export type CleanupCounts = {
  total: number; pending: number; processing: number;
  completed: number; failed: number; other: number;
};
export type NotificationCounts = Omit<CleanupCounts, "completed"> & { sent: number };
export type ServiceHealthData = {
  commentCleanup: CleanupCounts;
  recipeCleanup: CleanupCounts;
  notifications: NotificationCounts;
  notificationCutoverRecorded: boolean;
  commentCronActive: boolean | null;
  recipeCronActive: boolean | null;
};
export type ServiceHealthResult =
  | { status: "disabled" | "unavailable" }
  | { status: "ready"; authMs: number; databaseMs: number | null; data: ServiceHealthData | null; storage: HttpProbe };

export const TEST_LOGO_URL = "https://vvceibaxtpljppibrwyk.supabase.co/storage/v1/object/public/email-assets/cocihub-email-logo.png";

export function elapsedMs(start: number) {
  return Math.max(0, Math.round(performance.now() - start));
}

/** HTTP status and header type only. No body evaluation, credentials, redirects or retry. */
export async function probeHttp(url: string, mediaType: string): Promise<HttpProbe> {
  const started = performance.now();
  try {
    const response = await fetch(url, {
      method: "GET", credentials: "omit", redirect: "error", cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const ms = elapsedMs(started);
    const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    // Discard the body without rendering or reading it.
    if (response.body) void response.body.cancel().catch(() => undefined);
    return {
      status: response.status === 200 && type === mediaType ? "ok" : "unexpected",
      code: response.status, ms,
    };
  } catch {
    return { status: "unavailable", code: null, ms: null };
  }
}
