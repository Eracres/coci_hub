import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  allergenCoverageSchema,
  type AllergenCoverage,
} from "@/lib/recipes/allergen-coverage";


export async function getPublicAllergenCoverage(

  recipeId: string,

): Promise<AllergenCoverage | null> {

  try {

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(

      "get_public_recipe_allergen_coverage",

      {
        p_recipe_id: recipeId,
      },

    );

    if (error) {

      console.error(
        "PUBLIC ALLERGEN COVERAGE RPC ERROR",
        error.code,
      );

      return null;

    }

    const result =
      allergenCoverageSchema.safeParse(data);

    if (!result.success) {
      return null;
    }

    return result.data;

  } catch {

    console.error(
      "PUBLIC ALLERGEN COVERAGE UNAVAILABLE",
    );

    return null;

  }

}
