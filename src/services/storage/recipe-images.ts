import {
  buildRecipeImageUrl,
} from "@/lib/recipes/recipe-image-delivery";


export function getRecipeImageUrl(
  path: string,
  version?: number,
) {

  return buildRecipeImageUrl(
    path,
    version,
  );

}
