import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";


export type PublicRecipeAuthor = {
  displayName: string;
  avatarUrl: string | null;
};


type RecipeAuthorRow = {
  author_display_name: unknown;
  author_avatar_path: unknown;
};


const AVATAR_PATH_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/avatar-[0-9]{13}\.(jpg|png|webp)$/;


/* =========================================================
   GET PUBLIC RECIPE AUTHOR
========================================================= */

export async function getPublishedRecipeAuthor(
  recipeId: string,
): Promise<PublicRecipeAuthor | null> {
  try {
    const supabase =
      await createClient();


    const {
      data,
      error,
    } =
      await supabase.rpc(
        "get_published_recipe_author",
        {
          p_recipe_id:
            recipeId,
        },
      );


    if (error) {
      console.error(
        "GET PUBLIC RECIPE AUTHOR ERROR",
      );

      return null;
    }


    if (
      !Array.isArray(data) ||
      data.length !== 1 ||
      !data[0] ||
      typeof data[0] !== "object"
    ) {
      return null;
    }


    const author =
      data[0] as RecipeAuthorRow;


    const displayName =
      typeof author.author_display_name === "string"
        ? author.author_display_name.trim() ||
          "Usuario de CociHub"
        : "Usuario de CociHub";


    const avatarPath =
      typeof author.author_avatar_path === "string"
        ? author.author_avatar_path
        : null;


    let avatarUrl:
      string | null =
      null;


    if (
      avatarPath &&
      avatarPath === avatarPath.trim() &&
      AVATAR_PATH_PATTERN.test(avatarPath)
    ) {
      const result =
        supabase
          .storage
          .from("profile-avatars")
          .getPublicUrl(avatarPath);


      avatarUrl =
        result.data.publicUrl ||
        null;
    }


    return {
      displayName,
      avatarUrl,
    };

  } catch {
    console.error(
      "PUBLIC RECIPE AUTHOR UNAVAILABLE",
    );

    return null;
  }
}