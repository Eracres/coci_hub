import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { adminFoodCatalogDataSchema } from "@/schemas/admin-food-catalog-query-schema";

type CountResult = { count: number | null; error: unknown };
type RecentRecipe = { id: string; title: string; status: string; updated_at: string };

export function normalizeDashboardCount(result: CountResult): number | null {
  return result.error || typeof result.count !== "number" || !Number.isSafeInteger(result.count) || result.count < 0
    ? null
    : result.count;
}

/** A dashboard request has its own authorization check; layout is not its sole guard. */
export async function getAdminDashboardData() {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();
  if (profileError || !profile || profile.role !== "admin") redirect("/");

  // Exact HEAD counts under the current administrator's ordinary session/RLS.
  // Never fetch profile records for analytics or use privileged keys here.
  const [profiles, published, drafts, review, archived, categories, catalog, recent] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("recipes").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("recipes").select("id", { count: "exact", head: true }).eq("status", "draft"),
    supabase.from("recipes").select("id", { count: "exact", head: true }).eq("status", "pending_review"),
    supabase.from("recipes").select("id", { count: "exact", head: true }).eq("status", "archived"),
    supabase.from("categories").select("id", { count: "exact", head: true }),
    supabase.rpc("admin_get_food_catalog_page", { p_query: "", p_status: "all", p_page: 1, p_selected_id: null }),
    supabase.from("recipes").select("id,title,status,updated_at").order("updated_at", { ascending: false }).limit(5),
  ]);

  const parsedCatalog = catalog.error ? null : adminFoodCatalogDataSchema.safeParse(catalog.data);
  const catalogStats = parsedCatalog?.success ? parsedCatalog.data.statistics : null;
  const recentRows: RecentRecipe[] | null = !recent.error && Array.isArray(recent.data) && recent.data.length <= 5 && recent.data.every(
    (row): row is RecentRecipe => !!row && typeof row === "object" && typeof row.id === "string" && typeof row.title === "string" && typeof row.status === "string" && typeof row.updated_at === "string" && Number.isFinite(Date.parse(row.updated_at)),
  ) ? recent.data : null;

  return {
    profiles: normalizeDashboardCount(profiles),
    published: normalizeDashboardCount(published),
    drafts: normalizeDashboardCount(drafts),
    review: normalizeDashboardCount(review),
    archived: normalizeDashboardCount(archived),
    categories: normalizeDashboardCount(categories),
    catalogTotal: catalogStats?.total ?? null,
    catalogPending: catalogStats?.pending ?? null,
    recent: recentRows,
  };
}
