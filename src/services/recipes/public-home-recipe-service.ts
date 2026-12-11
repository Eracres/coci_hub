import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { mapRecipe, recipeRowSchema } from "@/services/recipes/public-recipe-list-service";
import type { PublicRecipeListItem } from "@/types/public-recipe";

const homeSelectionSchema = z.object({
  total: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  featured: z.array(recipeRowSchema).max(3),
  latest: z.array(recipeRowSchema).max(3),
}).strict();

export async function getPublicHomeRecipeSelection(): Promise<{
  total: number;
  featured: PublicRecipeListItem[];
  latest: PublicRecipeListItem[];
}> {
  let payload: unknown;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_public_home_recipe_selection");
    if (error) throw new Error("Home selection RPC failed");
    payload = data;
  } catch {
    console.error("PUBLIC HOME SELECTION RPC ERROR");
    throw new Error("No se pudieron cargar las recetas de inicio.");
  }

  const parsed = homeSelectionSchema.safeParse(payload);
  if (!parsed.success) throw new Error("La respuesta de inicio no es válida.");

  const { total, featured, latest } = parsed.data;
  const combined = [...featured, ...latest];
  if (featured.length > total
    || featured.some(row => !row.featured)
    || latest.length !== Math.min(3, total - featured.length)
    || new Set(combined.map(row => row.id)).size !== combined.length) {
    throw new Error("La selección de recetas de inicio es inconsistente.");
  }

  return {
    total,
    featured: featured.map(mapRecipe),
    latest: latest.map(mapRecipe),
  };
}
