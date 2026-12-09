import { NextResponse } from "next/server";

import {
  isPublicRecipeSearchWithinLimits,
  PUBLIC_RECIPE_SUGGESTION_LIMIT,
  searchPublishedRecipePage,
} from "@/services/recipes/public-recipe-list-service";

import type {
  PublicRecipeFilters,
} from "@/types/public-recipe-filters";


const MIN_SEARCH_LENGTH = 2;

const RESPONSE_HEADERS = {
  "Cache-Control": "no-store",
};


/* =========================================================
   PUBLIC RECIPE SEARCH SUGGESTIONS

   Phase 15.09:
   Request only the required suggestions from PostgreSQL.
========================================================= */

export async function GET(
  request: Request,
) {
  const { searchParams } = new URL(
    request.url,
  );

  const search = (
    searchParams.get("q") ?? ""
  ).trim();

  if (
    search.length < MIN_SEARCH_LENGTH
  ) {
    return NextResponse.json(
      {
        results: [],
      },
      {
        headers: RESPONSE_HEADERS,
      },
    );
  }

  const filters: PublicRecipeFilters = {
    search,

    category: "",

    recipeType: "",

    difficulty: "",

    tag: "",

    order: "featured",
  };

  if (
    !isPublicRecipeSearchWithinLimits(filters)
  ) {
    return NextResponse.json(
      {
        results: [],

        error:
          "El texto de búsqueda no es válido.",
      },
      {
        status: 400,

        headers: RESPONSE_HEADERS,
      },
    );
  }

  try {
    const result = await searchPublishedRecipePage(
      filters,
      {
        pageSize: PUBLIC_RECIPE_SUGGESTION_LIMIT,

        offset: 0,
      },
    );

    const suggestions = result.recipes.map(
      recipe => ({
        id: recipe.id,

        title: recipe.title,

        slug: recipe.slug,

        shortDescription: recipe.shortDescription,

        imageUrl: recipe.imageUrl,

        totalMinutes: recipe.totalMinutes,

        difficulty: recipe.difficulty,
      }),
    );

    return NextResponse.json(
      {
        results: suggestions,

        total: result.total,
      },
      {
        headers: RESPONSE_HEADERS,
      },
    );
  } catch {
    console.error(
      "PUBLIC RECIPE SEARCH SUGGESTIONS ERROR",
    );

    return NextResponse.json(
      {
        results: [],

        error:
          "No se pudieron cargar las sugerencias.",
      },
      {
        status: 500,

        headers: RESPONSE_HEADERS,
      },
    );
  }
}
