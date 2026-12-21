import "server-only";
import { z } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminCommunityTestEnabled } from "@/lib/admin/community-test-gate";
import type { TrafficDays } from "@/lib/analytics/traffic-contract";

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const time = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
});
const schema = z.strictObject({
  days: z.union([z.literal(7), z.literal(30), z.literal(90)]),
  today: day,
  start: day,
  profilesTotal: count,
  profilesCommunity: count,
  newProfilesTotal: count,
  newProfilesCommunity: count,
  participatingProfiles: count,
  commentsRetained: count,
  commentsHidden: count,
  ratingsRetained: count,
  recipesCreated: count,
  interactionsRetained: count,
  favorites: z.null(),
});
export type AdminCommunityData = z.infer<typeof schema>;
export type CommunityResult = { status: "disabled" | "unavailable" } | { status: "ready"; data: AdminCommunityData };

export function validateCommunityData(value: unknown, days: TrafficDays): AdminCommunityData | null {
  const parsed = schema.safeParse(value);
  if (!parsed.success) return null;
  const d = parsed.data;
  const activityRows = d.interactionsRetained + d.recipesCreated;
  const valid = d.days === days &&
    Date.parse(d.today + "T00:00:00Z") - Date.parse(d.start + "T00:00:00Z") === (days - 1) * 86400000 &&
    d.profilesCommunity <= d.profilesTotal && d.newProfilesTotal <= d.profilesTotal &&
    d.newProfilesCommunity <= d.newProfilesTotal && d.newProfilesCommunity <= d.profilesCommunity &&
    d.commentsHidden <= d.commentsRetained &&
    d.interactionsRetained === d.commentsRetained + d.ratingsRetained &&
    Number.isSafeInteger(activityRows) && d.participatingProfiles <= d.profilesCommunity &&
    d.participatingProfiles <= activityRows && (d.participatingProfiles === 0) === (activityRows === 0);
  return valid ? d : null;
}

/** Ordinary user session only. SQL independently rechecks admin role. */
export async function getAdminCommunityData(days: TrafficDays): Promise<CommunityResult> {
  if (!await isAdminCommunityTestEnabled()) return { status: "disabled" };
  const supabase = await createClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (claimsError || !userId) redirect("/login");
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", userId).single();
  if (profileError || profile?.role !== "admin") redirect("/");
  const { data, error } = await supabase.rpc("admin_get_community_v1", { p_days: days });
  if (error) return { status: "unavailable" };
  const valid = validateCommunityData(data, days);
  return valid ? { status: "ready", data: valid } : { status: "unavailable" };
}
