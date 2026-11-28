import {
  createClient,
} from "@/lib/supabase/server";

import type {
  RecipeBasicInfoFormData,
} from "@/schemas/recipe-basic-info-schema";

import type {
  RecipeServingsData,
} from "@/schemas/recipe-servings-schema";

import type {
  CommunityRecipeClassificationData,
  CommunityRecipeDifficulty,
} from "@/schemas/community-recipe-classification-schema";


/* =========================================================
   TYPES
========================================================= */

export type CommunityRecipeStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "archived";


export type CommunityRecipeEditorRecord = {
  id: string;
  author_id: string;
  title: string;
  slug: string;
  short_description: string | null;
  introduction: string | null;
  image_path: string | null;
  image_alt: string | null;
  recipe_type_id: string | null;
  difficulty: CommunityRecipeDifficulty | null;
  base_servings: number | null;
  status: CommunityRecipeStatus;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
};


/* =========================================================
   GET OWN RECIPE FOR EDITOR
========================================================= */

export async function getMyRecipeForEditor(
  recipeId: string,
  userId: string,
): Promise<CommunityRecipeEditorRecord | null> {

  const supabase =
    await createClient();


  // =======================================================
  // LOAD RECIPE CONTENT
  // =======================================================

  const {
    data,
    error,
  } = await supabase
    .from("recipes")
    .select(`
      id,
      author_id,
      title,
      slug,
      short_description,
      introduction,
      image_path,
      image_alt,
      recipe_type_id,
      difficulty,
      base_servings,
      status,
      created_at,
      updated_at
    `)
    .eq("id", recipeId)
    .eq("author_id", userId)
    .maybeSingle();


  if (error) {
    throw new Error(
      `No se pudo obtener la receta: ${error.message}`,
    );
  }


  if (!data) {
    return null;
  }


  // =======================================================
  // LOAD PRIVATE REVIEW METADATA
  // =======================================================
  //
  // AUD-136:
  // Review metadata must never be read directly.
  // The RPC validates ownership and administrator access.
  // =======================================================

  const {
    data: reviewInfo,
    error: reviewError,
  } = await supabase
    .rpc(
      "get_recipe_review_info",
      {
        p_recipe_id: recipeId,
      },
    )
    .maybeSingle();


  if (reviewError) {
    throw new Error(
      `No se pudo obtener la información de revisión: ${reviewError.message}`,
    );
  }


  if (!reviewInfo) {
    return null;
  }


  const recipe =
    data as Omit<
      CommunityRecipeEditorRecord,
      "review_notes"
    >;


  const metadata =
    reviewInfo as {
      review_notes: string | null;
    };


  return {
    ...recipe,

    review_notes:
      metadata.review_notes,
  };

}


/* =========================================================
   UPDATE OWN BASIC INFO
========================================================= */

export async function updateMyRecipeBasicInfo(
  recipeId: string,
  input: RecipeBasicInfoFormData,
) {

  const supabase =
    await createClient();


  const {
    error,
  } = await supabase.rpc(
    "update_my_recipe_basic_info",
    {
      p_recipe_id:
        recipeId,

      p_title:
        input.title,

      p_slug:
        input.slug,

      p_short_description:
        input.shortDescription,

      p_introduction:
        input.introduction,
    },
  );


  if (error) {
    throw error;
  }

}


/* =========================================================
   UPDATE OWN SERVINGS
========================================================= */

export async function updateMyRecipeServings(
  recipeId: string,
  input: RecipeServingsData,
) {

  const supabase =
    await createClient();


  const {
    error,
  } = await supabase.rpc(
    "update_my_recipe_servings",
    {
      p_recipe_id:
        recipeId,

      p_base_servings:
        input.baseServings,
    },
  );


  if (error) {
    throw error;
  }

}


/* =========================================================
   UPDATE OWN CLASSIFICATION
========================================================= */

export async function updateMyRecipeClassification(
  recipeId: string,
  input: CommunityRecipeClassificationData,
) {

  const supabase =
    await createClient();


  const {
    error,
  } = await supabase.rpc(
    "update_my_recipe_classification",
    {
      p_recipe_id:
        recipeId,

      p_recipe_type_id:
        input.recipeTypeId,

      p_difficulty:
        input.difficulty,

      p_category_ids:
        input.categoryIds,

      p_tag_ids:
        input.tagIds,
    },
  );


  if (error) {
    throw error;
  }

}