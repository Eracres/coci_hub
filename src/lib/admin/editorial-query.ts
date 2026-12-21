export type EditorialSearchParams = Record<string, string | string[] | undefined>;
export const recipeStatuses = ["all", "published", "draft", "pending_review", "archived"] as const;
export type EditorialRecipeStatus = typeof recipeStatuses[number];
export type EditorialRecipeQuery = { query: string; requestedPage: number; size: 5 | 8 | 12; status: EditorialRecipeStatus; sort: "recent" | "name"; layout: "table" | "cards" };
export type EditorialCategoryQuery = { query: string; requestedPage: number; size: 6 | 9 | 12; create: boolean };

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : value?.[0] ?? "";
}
function queryText(value: string | string[] | undefined) {
  // PostgREST accepts "*" as an alternative to the SQL wildcard. Treat
  // it as an unsupported search operator, never as an unrestricted pattern.
  return Array.from(first(value).trim().replace(/\*/g, "")).slice(0, 120).join("");
}
function pageNumber(value: string | string[] | undefined) {
  const raw = first(value);
  const number = Number(raw);
  return /^[0-9]+$/.test(raw) && Number.isSafeInteger(number) && number >= 1 && number <= 2147483647 ? number : 1;
}
export function parseRecipeEditorialQuery(params: EditorialSearchParams): EditorialRecipeQuery {
  const raw = first(params.status);
  const size = first(params.size);
  return {
    query: queryText(params.q),
    requestedPage: pageNumber(params.page),
    size: size === "5" ? 5 : size === "12" ? 12 : 8,
    status: recipeStatuses.find((status) => status === raw) ?? "all",
    sort: first(params.sort) === "name" ? "name" : "recent",
    layout: first(params.view) === "cards" ? "cards" : "table",
  };
}
export function parseCategoryEditorialQuery(params: EditorialSearchParams): EditorialCategoryQuery {
  const size = first(params.size);
  return { query: queryText(params.q), requestedPage: pageNumber(params.page), size: size === "6" ? 6 : size === "12" ? 12 : 9, create: first(params.create) === "1" };
}
export function literalContains(query: string) {
  return "%" + query.replace(/[\\%_]/g, (char) => "\\" + char) + "%";
}
export function pageBounds(total: number, requestedPage: number, size: number) {
  const pageCount = Math.max(1, Math.ceil(total / size));
  const page = Math.max(1, Math.min(requestedPage, pageCount));
  return { page, pageCount, from: (page - 1) * size, to: page * size - 1 };
}
export function recipeEditorialHref(query: EditorialRecipeQuery, changes: Partial<EditorialRecipeQuery> = {}) {
  const q = { ...query, ...changes };
  const params = new URLSearchParams();
  if (q.query) params.set("q", q.query);
  if (q.status !== "all") params.set("status", q.status);
  if (q.sort !== "recent") params.set("sort", q.sort);
  if (q.layout !== "table") params.set("view", q.layout);
  if (q.size !== 8) params.set("size", String(q.size));
  if (q.requestedPage > 1) params.set("page", String(q.requestedPage));
  return "/admin/recipes" + (params.size ? "?" + params.toString() : "");
}
export function categoryEditorialHref(query: EditorialCategoryQuery, changes: Partial<EditorialCategoryQuery> = {}) {
  const q = { ...query, ...changes };
  const params = new URLSearchParams();
  if (q.query) params.set("q", q.query);
  if (q.size !== 9) params.set("size", String(q.size));
  if (q.requestedPage > 1) params.set("page", String(q.requestedPage));
  if (q.create) params.set("create", "1");
  return "/admin/categories" + (params.size ? "?" + params.toString() : "");
}
