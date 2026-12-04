import {
  RecipeRatingControl,
} from "@/components/recipes/recipe-rating-control";

import {
  RecipeAuthorAttribution,
} from "@/components/recipes/recipe-author-attribution";

import {
  getRecipeRatingSummary,
} from "@/services/recipes/recipe-rating-service";

import {
  getPublishedRecipeAuthor,
} from "@/services/recipes/public-recipe-author-service";


type RecipeRatingSummaryProps = {
  recipeId:
    string;
};


/* =========================================================
   PUBLIC RECIPE HERO SUMMARY
========================================================= */

export async function RecipeRatingSummary({
  recipeId,
}: RecipeRatingSummaryProps) {
  const [
    summary,
    author,
  ] =
    await Promise.all([
      getRecipeRatingSummary(
        recipeId,
      ),

      getPublishedRecipeAuthor(
        recipeId,
      ),
    ]);


  return (
    <div className="space-y-3">
      {author ? (
        <RecipeAuthorAttribution
          key={
            author.avatarUrl ??
            "author-without-avatar"
          }
          displayName={
            author.displayName
          }
          avatarUrl={
            author.avatarUrl
          }
        />
      ) : null}


      <RecipeRatingControl
        recipeId={
          recipeId
        }
        ratingCount={
          summary.ratingCount
        }
        averageRating={
          summary.averageRating
        }
        currentUserRating={
          summary.currentUserRating
        }
        isAuthenticated={
          summary.isAuthenticated
        }
      />
    </div>
  );
}