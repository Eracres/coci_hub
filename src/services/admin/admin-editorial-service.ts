import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { literalContains, pageBounds, type EditorialCategoryQuery, type EditorialRecipeQuery } from "@/lib/admin/editorial-query";

type CountResult = { count: number | null; error: unknown };
export type EditorialRecipe = {
  id: string; title: string; slug: string; short_description: string | null;
  status: string; updated_at: string;
};
export type EditorialCategory = { id: string; name: string; slug: string; description: string | null; recipeCount: number | null };

async function adminClient() {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) redirect("/login");
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", userId).single();
  if (profileError || profile?.role !== "admin") redirect("/");
  return supabase;
}

export function exactCount(result: CountResult) {
  return !result.error && typeof result.count === "number" && Number.isSafeInteger(result.count) && result.count >= 0 ? result.count : null;
}
function requiredCount(result: CountResult) {
  const count = exactCount(result);
  if (count === null) throw new Error("No se pudo obtener el total del listado.");
  return count;
}

export async function getEditorialRecipes(request: EditorialRecipeQuery) {
  const supabase = await adminClient();
  function countQuery(status: string) {
    return supabase.from("recipes").select("id", { count: "exact", head: true }).eq("status", status);
  }
  let filtered = supabase.from("recipes").select("id", { count: "exact", head: true });
  if (request.status !== "all") filtered = filtered.eq("status", request.status);
  if (request.query) filtered = filtered.ilike("title", literalContains(request.query));
  const [totalResult, published, draft, review, archived] = await Promise.all([
    filtered, countQuery("published"), countQuery("draft"), countQuery("pending_review"), countQuery("archived"),
  ]);
  const total = requiredCount(totalResult);
  const bounds = pageBounds(total, request.requestedPage, request.size);
  let rows = supabase.from("recipes").select("id,title,slug,short_description,status,updated_at");
  if (request.status !== "all") rows = rows.eq("status", request.status);
  if (request.query) rows = rows.ilike("title", literalContains(request.query));
  const { data, error } = await rows.order(request.sort === "name" ? "title" : "updated_at", { ascending: request.sort === "name" }).order("id", { ascending: true }).range(bounds.from, bounds.to);
  if (error || !Array.isArray(data) || data.length > request.size) throw new Error("No se pudieron cargar las recetas.");
  const items = data as EditorialRecipe[];

  // Category labels are bounded to the current page; no all-recipes or all-categories list.
  // Read each recipe's labels via its verified join table with a hard cap and explicit truncation.
  const categoryLabels = await Promise.all(items.map(async (recipe) => {
    const { data, error, count } = await supabase.from("recipe_categories").select("categories(name)", { count: "exact" }).eq("recipe_id", recipe.id).order("category_id", { ascending: true }).limit(5);
    if (error || !Array.isArray(data) || typeof count !== "number") return { id: recipe.id, labels: null, extra: null };
    const labels = data.flatMap((row) => {
      const relation: unknown = row.categories;
      if (relation && typeof relation === "object" && "name" in relation && typeof relation.name === "string") return [relation.name];
      if (Array.isArray(relation)) return relation.flatMap((entry: unknown) => entry && typeof entry === "object" && "name" in entry && typeof entry.name === "string" ? [entry.name] : []);
      return [];
    });
    if (labels.length !== data.length) return { id: recipe.id, labels: null, extra: null };
    return { id: recipe.id, labels, extra: Math.max(0, count - labels.length) };
  }));

  return {
    total, ...bounds, items,
    categoryLabels: Object.fromEntries(categoryLabels.map(({ id, labels, extra }) => [id, { labels, extra }])),
    stats: { published: exactCount(published), draft: exactCount(draft), pending_review: exactCount(review), archived: exactCount(archived) },
  };
}

export async function getEditorialCategories(request: EditorialCategoryQuery) {
  const supabase = await adminClient();
  let filtered = supabase.from("categories").select("id", { count: "exact", head: true });
  if (request.query) filtered = filtered.ilike("name", literalContains(request.query));
  const [count, globalCount] = await Promise.all([
    filtered, supabase.from("categories").select("id", { count: "exact", head: true }),
  ]);
  const total = requiredCount(count);
  const bounds = pageBounds(total, request.requestedPage, request.size);
  let rows = supabase.from("categories").select("id,name,slug,description");
  if (request.query) rows = rows.ilike("name", literalContains(request.query));
  const { data, error } = await rows.order("name", { ascending: true }).order("id", { ascending: true }).range(bounds.from, bounds.to);
  if (error || !Array.isArray(data) || data.length > request.size) throw new Error("No se pudieron cargar las categorías.");
  const items: EditorialCategory[] = await Promise.all(data.map(async (row) => ({
    ...row,
    recipeCount: exactCount(await supabase.from("recipe_categories").select("recipe_id", { count: "exact", head: true }).eq("category_id", row.id)),
  })));

  return { total, ...bounds, globalCount: exactCount(globalCount), items };
}
