import "server-only";
import { z } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminAuditTestEnabled } from "@/lib/admin/audit-test-gate";
import type { TrafficDays } from "@/lib/analytics/traffic-contract";

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const time = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
});
const instant = z.iso.datetime({ offset: true }).refine((value) => Number.isFinite(Date.parse(value)));
const event = z.strictObject({
  kind: z.enum(["hidden", "restored", "deleted", "image_reopened"]),
  occurredAt: instant,
});
const schema = z.strictObject({
  days: z.union([z.literal(7), z.literal(30), z.literal(90)]),
  start: day,
  today: day,
  observedAt: instant,
  hidden: count,
  restored: count,
  deleted: count,
  imageReopened: count,
  catalogReviewsRetained: count,
  events: z.array(event).max(20),
});

export type AdminAuditData = z.infer<typeof schema>;
export type AuditResult = { status: "disabled" | "unavailable" } | { status: "ready"; data: AdminAuditData };
const madridDate = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Europe/Madrid" });
function localDay(value: string) {
  const parts = madridDate.formatToParts(new Date(value));
  const get = (kind: string) => parts.find((part) => part.type === kind)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function validateAuditData(value: unknown, days: TrafficDays): AdminAuditData | null {
  const parsed = schema.safeParse(value);
  if (!parsed.success) return null;
  const d = parsed.data;
  const total = d.hidden + d.restored + d.deleted + d.imageReopened;
  if (d.days !== days || !Number.isSafeInteger(total) ||
      Date.parse(d.today + "T00:00:00Z") - Date.parse(d.start + "T00:00:00Z") !== (days - 1) * 86400000 ||
      localDay(d.observedAt) !== d.today || d.events.length !== Math.min(total, 20)) return null;
  const available = { hidden: d.hidden, restored: d.restored, deleted: d.deleted, image_reopened: d.imageReopened };
  let previous = Date.parse(d.observedAt);
  for (const row of d.events) {
    const timestamp = Date.parse(row.occurredAt);
    const date = localDay(row.occurredAt);
    if (date < d.start || date > d.today || timestamp > previous || available[row.kind] <= 0) return null;
    available[row.kind]--;
    previous = timestamp;
  }
  return d;
}

/** Ordinary authenticated session; the restricted RPC independently verifies the live admin role. */
export async function getAdminAuditData(days: TrafficDays): Promise<AuditResult> {
  if (!await isAdminAuditTestEnabled()) return { status: "disabled" };
  const supabase = await createClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (claimsError || !userId) redirect("/login");
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", userId).single();
  if (profileError || profile?.role !== "admin") redirect("/");
  try {
    const { data, error } = await supabase.rpc("admin_get_audit_v1", { p_days: days });
    if (error) return { status: "unavailable" };
    const valid = validateAuditData(data, days);
    return valid ? { status: "ready", data: valid } : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}
