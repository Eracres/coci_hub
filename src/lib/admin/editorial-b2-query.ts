import { z } from "zod";
import { parseCatalogSearchParams } from "@/schemas/admin-food-catalog-query-schema";
import type { EditorialSearchParams } from "@/lib/admin/editorial-query";

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : value?.[0] ?? "";
}
function page(value: string | string[] | undefined) {
  const raw = first(value);
  const number = Number(raw);
  return /^[0-9]+$/.test(raw) && Number.isSafeInteger(number) && number >= 1 && number <= 2147483647 ? number : 1;
}
export function parseIngredientEditorialQuery(params: EditorialSearchParams) {
  const size = first(params.size);
  return { ...parseCatalogSearchParams(params), size: size === "5" ? 5 as const : size === "12" ? 12 as const : 8 as const };
}
export type IngredientEditorialQuery = ReturnType<typeof parseIngredientEditorialQuery>;
export function ingredientEditorialHref(request: IngredientEditorialQuery, changes: Partial<IngredientEditorialQuery> = {}) {
  const q = { ...request, ...changes };
  const p = new URLSearchParams();
  if (q.query) p.set("q", q.query);
  if (q.status !== "all") p.set("status", q.status);
  if (q.size !== 8) p.set("size", String(q.size));
  if (q.requestedPage > 1) p.set("page", String(q.requestedPage));
  if (q.editId) p.set("edit", q.editId);
  return "/admin/ingredients" + (p.size ? "?" + p : "");
}
const commentStatuses = ["all", "visible", "hidden"] as const;
export type CommentStatus = typeof commentStatuses[number];
export function parseCommentEditorialQuery(params: EditorialSearchParams) {
  const id = z.string().uuid().safeParse(first(params.recipe));
  return {
    query: Array.from(first(params.q).trim()).slice(0,160).join(""),
    status: commentStatuses.find(s=>s===first(params.status)) ?? "all" as CommentStatus,
    recipePage: page(params.page),
    recipeId: id.success ? id.data.toLowerCase() : null,
    commentPage: page(params.comments),
  };
}
export type CommentEditorialQuery = ReturnType<typeof parseCommentEditorialQuery>;
export function commentEditorialHref(request: CommentEditorialQuery, changes: Partial<CommentEditorialQuery> = {}) {
  const q = { ...request, ...changes };
  const p = new URLSearchParams();
  if (q.query) p.set("q",q.query);
  if (q.status!=="all") p.set("status",q.status);
  if (q.recipePage>1) p.set("page",String(q.recipePage));
  if (q.recipeId) p.set("recipe",q.recipeId);
  if (q.commentPage>1) p.set("comments",String(q.commentPage));
  return "/admin/comments"+(p.size?"?"+p:"");
}
