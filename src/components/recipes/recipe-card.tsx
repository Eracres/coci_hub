/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import {
  ArrowRight,
  Clock3,
  Star,
  Users,
} from "lucide-react";

import type {
  PublicRecipeListItem,
} from "@/types/public-recipe";


type RecipeCardRatingSummary = {
  ratingCount:
    number;

  averageRating:
    number | null;
};


type RecipeCardProps = {
  recipe:
    PublicRecipeListItem;

  ratingSummary?:
    RecipeCardRatingSummary | null;
};


function getDifficultyLabel(
  difficulty:
    PublicRecipeListItem["difficulty"],
) {
  switch (
    difficulty
  ) {
    case "easy":
      return "Fácil";

    case "medium":
      return "Media";

    case "hard":
      return "Difícil";

    default:
      return null;
  }
}


function getRatingCountLabel(
  count:
    number,
) {
  return count ===
    1
    ? "1 valoración"
    : `${count} valoraciones`;
}


export function RecipeCard({
  recipe,
  ratingSummary = null,
}: RecipeCardProps) {
  const difficultyLabel =
    getDifficultyLabel(
      recipe.difficulty,
    );


  const hasRatings =
    ratingSummary !==
      null &&
    ratingSummary.ratingCount >
      0 &&
    ratingSummary.averageRating !==
      null;


  return (
    <article className="group h-full">
      <Link
        href={`/recipes/${recipe.slug}`}
        className="cocihub-card cocihub-recipe-card"
      >
        {/* =================================================
            IMAGE
        ================================================= */}

        <div className="cocihub-card-media">
          {recipe.imageUrl ? (
            <img
              loading="lazy"
              decoding="async"
              src={
                recipe.imageUrl
              }
              alt={
                recipe.title
              }
              className="cocihub-card-photo"
            />
          ) : (
            <div className="flex h-full items-center justify-center px-6 text-center">
              <span className="rounded-full border border-border bg-surface/90 px-4 py-2 text-sm text-muted-foreground shadow-sm">
                Imagen no disponible
              </span>
            </div>
          )}





          {recipe.featured ? (
            <div className="cocihub-card-featured">
              <Star
                className="size-3.5 fill-current text-current"
                aria-hidden="true"
              />

              Destacada
            </div>
          ) : null}



        </div>


        {/* =================================================
            CONTENT
        ================================================= */}

        <div className="flex flex-1 flex-col p-5">

          {/* =================================================
              TITLE
          ================================================= */}

          <h2 className="font-serif text-[1.35rem] font-bold leading-tight text-foreground transition-colors duration-200 group-hover:text-[var(--ch-card-brand)]">
            {
              recipe.title
            }
          </h2>


          {/* =================================================
              DESCRIPTION
          ================================================= */}

          {recipe.shortDescription ? (
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
              {
                recipe.shortDescription
              }
            </p>
          ) : null}


          {/* =================================================
              RATING
          ================================================= */}

          {hasRatings ? (
            <div className="mt-4 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full cocihub-card-rating px-2.5 py-1 text-xs font-semibold">
                <Star
                  className="size-3.5 fill-current text-current"
                  aria-hidden="true"
                />

                {ratingSummary.averageRating!.toLocaleString(
                  "es-ES",
                  {
                    minimumFractionDigits:
                      1,

                    maximumFractionDigits:
                      1,
                  },
                )}
              </span>


              <span className="text-xs text-muted-foreground">
                {
                  getRatingCountLabel(
                    ratingSummary.ratingCount,
                  )
                }
              </span>
            </div>
          ) : null}


          {/* =================================================
              META
          ================================================= */}

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
            {recipe.totalMinutes >
            0 ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock3
                  className="size-4 cocihub-meta-icon"
                  aria-hidden="true"
                />

                {
                  recipe.totalMinutes
                } min
              </span>
            ) : null}


            {recipe.baseServings ? (
              <span className="inline-flex items-center gap-1.5">
                <Users
                  className="size-4 cocihub-meta-icon"
                  aria-hidden="true"
                />

                {
                  recipe.baseServings
                }{" "}
                {recipe.baseServings ===
                1
                  ? "ración"
                  : "raciones"}
              </span>
            ) : null}
            {difficultyLabel ? (
              <span className="cocihub-card-difficulty" data-difficulty={recipe.difficulty}>{difficultyLabel}</span>
            ) : null}
          </div>


          {/* =================================================
              FOOTER
          ================================================= */}

          <div className="mt-auto pt-5">
            <div className="border-t border-border pt-4">
              <span className="inline-flex items-center gap-2 text-sm font-semibold cocihub-card-action">
                Ver receta

                <ArrowRight
                  className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}