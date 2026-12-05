"use server";

import {
  getRecipeComments,
  type RecipeCommentsResult,
} from "@/services/recipes/recipe-comment-service";

type CommentPageActionResult =
  | { success: true; page: RecipeCommentsResult }
  | { success: false; message: string };

export async function getRecipeCommentsPageAction(
  recipeId: string,
  cursor: unknown = null,
): Promise<CommentPageActionResult> {
  try {
    const page = await getRecipeComments(
      recipeId,
      cursor,
    );

    return { success: true, page };
  } catch {
    return {
      success: false,
      message: "No se pudieron cargar los comentarios. Inténtalo de nuevo.",
    };
  }
}
