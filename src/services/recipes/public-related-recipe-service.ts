import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { mapRecipe, recipeRowSchema } from "@/services/recipes/public-recipe-list-service";
import type { PublicRecipeDetail, PublicRecipeListItem } from "@/types/public-recipe";

const relatedRecipesSchema = z.array(recipeRowSchema).max(24);

export async function getRelatedPublishedRecipes(
  recipe: PublicRecipeDetail,
  limit = 3,
): Promise<PublicRecipeListItem[]> {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 24) {
    throw new Error("El límite de recetas relacionadas no es válido.");
  }

  let payload: unknown;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_related_published_recipes", {
      p_recipe_id: recipe.id,
      p_limit: limit,
    });
    if (error) throw new Error("Related recipes RPC failed");
    payload = data;
  } catch {
    console.error("PUBLIC RELATED RECIPES RPC ERROR");
    throw new Error("No se pudieron cargar las recetas relacionadas.");
  }

  const parsed = relatedRecipesSchema.safeParse(payload);
  if (!parsed.success || parsed.data.length > limit
    || parsed.data.some(row => row.id === recipe.id)
    || new Set(parsed.data.map(row => row.id)).size !== parsed.data.length) {
    throw new Error("La respuesta de recetas relacionadas no es válida.");
  }
  return parsed.data.map(mapRecipe);
}
