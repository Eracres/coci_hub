import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isAdminServicesTestEnabled } from "@/lib/admin/services-test-gate";
import {
  elapsedMs, probeHttp, TEST_LOGO_URL,
  type ServiceHealthData, type ServiceHealthResult,
} from "@/lib/admin/service-health-contract";

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const base = { total: count, pending: count, processing: count, failed: count, other: count };
const cleanup = z.strictObject({ ...base, completed: count }).refine(d =>
  d.total === d.pending + d.processing + d.failed + d.other + d.completed);
const notifications = z.strictObject({ ...base, sent: count }).refine(d =>
  d.total === d.pending + d.processing + d.failed + d.other + d.sent);
const schema = z.strictObject({
  commentCleanup: cleanup,
  recipeCleanup: cleanup,
  notifications,
  notificationCutoverRecorded: z.boolean(),
  commentCronActive: z.boolean().nullable(),
  recipeCronActive: z.boolean().nullable(),
});
export function validateServiceHealth(value: unknown): ServiceHealthData | null {
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** No secrets, no arbitrary URL, no data until live user and profile role are verified. */
export async function getAdminServiceHealth(): Promise<ServiceHealthResult> {
  if (!await isAdminServicesTestEnabled()) return { status: "disabled" };
  try {
    const supabase = await createClient();
    const authStart = performance.now();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    const authMs = elapsedMs(authStart);
    if (authError || !auth?.user?.id) return { status: "unavailable" };
    const { data: profile, error: profileError } = await supabase.from("profiles")
      .select("role").eq("id", auth.user.id).abortSignal(AbortSignal.timeout(15000)).single();
    if (profileError || profile?.role !== "admin") return { status: "unavailable" };

    async function readDatabase() {
      const start = performance.now();
      try {
        const { data, error } = await supabase.rpc("admin_get_service_health_v1")
          .abortSignal(AbortSignal.timeout(15000));
        const valid = error ? null : validateServiceHealth(data);
        return { data: valid, databaseMs: valid ? elapsedMs(start) : null };
      } catch {
        return { data: null, databaseMs: null };
      }
    }
    const [db, storage] = await Promise.all([
      readDatabase(), probeHttp(TEST_LOGO_URL, "image/png"),
    ]);
    return { status: "ready", authMs, ...db, storage };
  } catch {
    return { status: "unavailable" };
  }
}
