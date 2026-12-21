import "server-only";
import { z } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminEditorialB2Enabled } from "@/lib/admin/editorial-b2-gate";
import type { CommentEditorialQuery, IngredientEditorialQuery } from "@/lib/admin/editorial-b2-query";
import { adminFoodAllergenOptionSchema, adminFoodCatalogItemSchema } from "@/schemas/admin-food-catalog-query-schema";
import { buildCommentImageUrl } from "@/lib/recipes/recipe-image-delivery";
import type { AdminRecipeComment } from "@/services/recipes/admin-recipe-comment-service";

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const positive = count.min(1);
const uuid = z.string().uuid();
const stamp = z.string().min(1);
const catalog = z.object({
  items: z.array(adminFoodCatalogItemSchema).max(12),
  selectedItem: adminFoodCatalogItemSchema.nullable(),
  allergens: z.array(adminFoodAllergenOptionSchema),
  statistics: z.object({ total: count, pending: count, reviewed: count, inactive: count }),
  filteredTotal: count, page: positive, pageCount: positive,
  pageSize: z.union([z.literal(5),z.literal(8),z.literal(12)]),
});
const recipeGroup = z.object({ id:uuid, title:z.string(), slug:z.string(), total:positive, hidden:count, matched:positive, latest:stamp });
const commentRow = z.object({
  comment_id:uuid, recipe_id:uuid, recipe_title:z.string(), recipe_slug:z.string(),
  author_id:uuid, author_display_name:z.string(), author_avatar_url:z.string().nullable(),
  body:z.string(), image_paths:z.array(z.string()).nullable(), is_hidden:z.boolean(),
  hidden_at:stamp.nullable(), hidden_by:uuid.nullable(), hidden_by_display_name:z.string().nullable(),
  created_at:stamp, updated_at:stamp,
});
const comments = z.object({
  statistics: z.object({ total: count, visible: count, hidden: count }),
  groups: z.array(recipeGroup).max(6), groupTotal:count, groupPage:positive, groupPages:positive,
  selectedId:uuid.nullable(), commentTotal:count, commentPage:positive, commentPages:positive,
  comments:z.array(commentRow).max(5),
});
function validPage(total:number,page:number,pages:number,size:number,length:number) {
  return pages===Math.max(1,Math.ceil(total/size)) && page<=pages &&
    length===Math.max(0,Math.min(size,total-(page-1)*size));
}
async function adminClient() {
  if (!await isAdminEditorialB2Enabled()) throw new Error("B2 no está habilitado en este entorno.");
  const supabase = await createClient();
  const { data:claimsData,error:claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) redirect("/login");
  const { data:profile,error:profileError } = await supabase.from("profiles").select("role").eq("id",userId).single();
  if (profileError || profile?.role!=="admin") redirect("/");
  return supabase;
}
export async function getIngredientEditorialData(request:IngredientEditorialQuery) {
  const supabase = await adminClient();
  const {data,error} = await supabase.rpc("admin_get_food_catalog_page_v2",{
    p_query:request.query,p_status:request.status,p_page:request.requestedPage,p_selected_id:request.selectedId,p_page_size:request.size,
  });
  if(error) throw new Error("No se pudo cargar el catálogo editorial. Comprueba la migración B2 en TEST.");
  const d = catalog.parse(data);
  if(d.pageSize!==request.size || d.page!==Math.min(request.requestedPage,d.pageCount) ||
     !validPage(d.filteredTotal,d.page,d.pageCount,d.pageSize,d.items.length) ||
     d.statistics.pending+d.statistics.reviewed!==d.statistics.total || d.statistics.inactive>d.statistics.total ||
     d.filteredTotal>d.statistics.total || (d.selectedItem && d.selectedItem.id!==request.selectedId))
    throw new Error("Metadatos del catálogo inconsistentes.");
  return d;
}
export async function getCommentEditorialData(request:CommentEditorialQuery) {
  const supabase = await adminClient();
  const {data,error} = await supabase.rpc("admin_get_recipe_comment_page_v2",{
    p_query:request.query,p_status:request.status,p_recipe_page:request.recipePage,p_recipe_id:request.recipeId,p_comment_page:request.commentPage,
  });
  if(error) throw new Error("No se pudo cargar la moderación editorial. Comprueba la migración B2 en TEST.");
  const d = comments.parse(data);
  const group = d.groups.find(g=>g.id===d.selectedId);
  const expectedGroup = d.groups.find(g=>g.id===request.recipeId) ?? d.groups[0];
  const expectedCommentsPage = group?.id===request.recipeId ? Math.min(request.commentPage,d.commentPages) : 1;
  if(d.statistics.visible+d.statistics.hidden!==d.statistics.total || d.groupTotal>d.statistics.total ||
     d.groupPage!==Math.min(request.recipePage,d.groupPages) ||
     !validPage(d.groupTotal,d.groupPage,d.groupPages,6,d.groups.length) ||
     !validPage(d.commentTotal,d.commentPage,d.commentPages,5,d.comments.length) ||
     d.selectedId!==(expectedGroup?.id??null) || d.commentPage!==expectedCommentsPage ||
     d.commentTotal!==(group?.matched??0) ||
     d.groups.some(g=>g.hidden>g.total || g.matched!==(request.status==="all"?g.total:request.status==="hidden"?g.hidden:g.total-g.hidden)) ||
     d.comments.some(c=>c.recipe_id!==d.selectedId || (request.status!=="all" && c.is_hidden!==(request.status==="hidden"))))
    throw new Error("Metadatos de moderación inconsistentes.");
  const rows:AdminRecipeComment[] = d.comments.map(c=>({
    id:c.comment_id,recipeId:c.recipe_id,recipeTitle:c.recipe_title,recipeSlug:c.recipe_slug,
    authorId:c.author_id,authorDisplayName:c.author_display_name,authorAvatarUrl:c.author_avatar_url,body:c.body,
    images:(c.image_paths??[]).flatMap(path=>{const url=buildCommentImageUrl(path); return url?[{path,url}]:[];}),
    isHidden:c.is_hidden,hiddenAt:c.hidden_at,hiddenBy:c.hidden_by,hiddenByDisplayName:c.hidden_by_display_name,
    createdAt:c.created_at,updatedAt:c.updated_at,
  }));
  return {...d, comments:rows, selectedGroup:group ?? null};
}
