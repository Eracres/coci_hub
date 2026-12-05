import {
  RecipeCommentsPanel,
} from "@/components/recipes/recipe-comments-panel";

import {
  getRecipeComments,
} from "@/services/recipes/recipe-comment-service";

type RecipeCommentsSectionProps = {
  recipeId: string;
};

export async function RecipeCommentsSection({
  recipeId,
}: RecipeCommentsSectionProps) {
  const initialPage =
    await getRecipeComments(recipeId);

  return (
    <RecipeCommentsPanel
      key={recipeId}
      recipeId={recipeId}
      initialPage={initialPage}
    />
  );
}
