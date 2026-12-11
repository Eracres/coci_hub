import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import {
  buildRecipeImageUrl,
} from "@/lib/recipes/recipe-image-delivery";

import type {
  PublicRecipeListItem,
} from "@/types/public-recipe";

import type {
  PublicRecipeFilterOption,
  PublicRecipeFilterOptions,
  PublicRecipeFilters,
  PublicRecipeSearchResult,
} from "@/types/public-recipe-filters";


/* =========================================================
   CociHub - Public recipe search
   Phase 15.09
========================================================= */

export const PUBLIC_RECIPE_PAGE_SIZE = 24;

export const PUBLIC_RECIPE_SUGGESTION_LIMIT = 5;

export const PUBLIC_RECIPE_MAX_PAGE_SIZE = 100;

export const PUBLIC_RECIPE_MAX_OFFSET = 2147483647;

export const PUBLIC_RECIPE_MAX_SEARCH_LENGTH = 512;

const MAX_FILTER_LENGTH = 160;


/* =========================================================
   RPC RESPONSE CONTRACT
========================================================= */

export const recipeRowSchema = z.object({
  id: z.string().min(1),

  title: z.string(),

  slug: z.string().min(1),

  short_description: z.string().nullable(),

  image_path: z.string().nullable(),

  difficulty: z.enum([
    "easy",
    "medium",
    "hard",
  ]).nullable(),

  base_servings: z.number().nullable(),

  preparation_minutes: z.number().nullable(),

  elaboration_minutes: z.number().nullable(),

  featured: z.boolean(),

  published_at: z.string().nullable(),
}).strict();


const searchResultSchema = z.object({
  total: z.number()
    .int()
    .nonnegative()
    .max(Number.MAX_SAFE_INTEGER),

  recipes: z.array(recipeRowSchema),
}).strict();


type RecipeSearchRow = z.infer<
  typeof recipeRowSchema
>;


type SearchPagination = {
  pageSize: number;

  offset: number;
};


/* =========================================================
   INPUT VALIDATION
========================================================= */

export function isPublicRecipeSearchWithinLimits(
  filters: PublicRecipeFilters,
): boolean {
  const values = [
    filters.search,
    filters.category,
    filters.recipeType,
    filters.tag,
  ];

  if (
    values.some(value =>
      value.includes("\u0000"),
    )
  ) {
    return false;
  }

  return (
    Array.from(filters.search).length
      <= PUBLIC_RECIPE_MAX_SEARCH_LENGTH

    && Array.from(filters.category).length
      <= MAX_FILTER_LENGTH

    && Array.from(filters.recipeType).length
      <= MAX_FILTER_LENGTH

    && Array.from(filters.tag).length
      <= MAX_FILTER_LENGTH
  );
}


function validatePagination({
  pageSize,
  offset,
}: SearchPagination): void {
  if (
    !Number.isSafeInteger(pageSize)

    || pageSize < 1

    || pageSize > PUBLIC_RECIPE_MAX_PAGE_SIZE

    || !Number.isSafeInteger(offset)

    || offset < 0

    || offset > PUBLIC_RECIPE_MAX_OFFSET
  ) {
    throw new Error(
      "La paginación de recetas no es válida.",
    );
  }
}


/* =========================================================
   MAP PROTECTED RECIPE CARD
========================================================= */

export function mapRecipe(
  row: RecipeSearchRow,
): PublicRecipeListItem {
  return {
    id: row.id,

    title: row.title,

    slug: row.slug,

    shortDescription: row.short_description,

    imagePath: row.image_path,

    imageUrl: buildRecipeImageUrl(
      row.image_path,
    ),

    difficulty: row.difficulty,

    baseServings: row.base_servings,

    preparationMinutes: row.preparation_minutes,

    elaborationMinutes: row.elaboration_minutes,

    totalMinutes:
      (row.preparation_minutes ?? 0)
      + (row.elaboration_minutes ?? 0),

    featured: row.featured,

    publishedAt: row.published_at,
  };
}


/* =========================================================
   BOUNDED DATABASE SEARCH
========================================================= */

export async function searchPublishedRecipePage(
  filters: PublicRecipeFilters,

  pagination: SearchPagination = {
    pageSize: PUBLIC_RECIPE_PAGE_SIZE,

    offset: 0,
  },
): Promise<PublicRecipeSearchResult> {
  validatePagination(pagination);

  if (
    !isPublicRecipeSearchWithinLimits(filters)
  ) {
    throw new Error(
      "Los parámetros de búsqueda no son válidos.",
    );
  }

  const supabase = await createClient();

  const { pageSize, offset } = pagination;

  let payload: unknown;

  try {
    const { data, error } = await supabase.rpc(
      "search_published_recipes",
      {
        p_search: filters.search,

        p_category: filters.category,

        p_recipe_type: filters.recipeType,

        p_difficulty: filters.difficulty,

        p_tag: filters.tag,

        p_order: filters.order,

        p_page_size: pageSize,

        p_page_offset: offset,
      },
    );

    if (error) {
      throw new Error(
        "Public recipe search RPC failed",
      );
    }

    payload = data;
  } catch {
    console.error(
      "PUBLIC RECIPE SEARCH RPC ERROR",
    );

    throw new Error(
      "No se pudieron cargar las recetas.",
    );
  }

  const parsed = searchResultSchema.safeParse(
    payload,
  );

  if (!parsed.success) {
    throw new Error(
      "La respuesta del buscador no es válida.",
    );
  }

  const { total, recipes } = parsed.data;

  const expectedLength = Math.min(
    pageSize,
    Math.max(0, total - offset),
  );

  if (
    recipes.length !== expectedLength

    || new Set(
      recipes.map(recipe => recipe.id),
    ).size !== recipes.length
  ) {
    throw new Error(
      "La página de recetas es inconsistente.",
    );
  }

  return {
    total,

    recipes: recipes.map(mapRecipe),
  };
}


/* =========================================================
   COMPLETE SEARCH COMPATIBILITY

   Preserve consumers that require the complete filtered
   recipe collection, such as category detail pages.

   Each individual database request remains bounded.
========================================================= */

export async function searchPublishedRecipes(
  filters: PublicRecipeFilters,
): Promise<PublicRecipeSearchResult> {
  const firstPage = await searchPublishedRecipePage(
    filters,
    {
      pageSize: PUBLIC_RECIPE_MAX_PAGE_SIZE,

      offset: 0,
    },
  );

  const total = firstPage.total;

  const recipes = [...firstPage.recipes];

  const seenIds = new Set(
    recipes.map(recipe => recipe.id),
  );

  while (recipes.length < total) {
    const nextPage = await searchPublishedRecipePage(
      filters,
      {
        pageSize: PUBLIC_RECIPE_MAX_PAGE_SIZE,

        offset: recipes.length,
      },
    );

    if (
      nextPage.total !== total

      || nextPage.recipes.length === 0

      || nextPage.recipes.some(
        recipe => seenIds.has(recipe.id),
      )
    ) {
      throw new Error(
        "El catálogo ha cambiado durante la búsqueda. Inténtalo de nuevo.",
      );
    }

    for (const recipe of nextPage.recipes) {
      seenIds.add(recipe.id);

      recipes.push(recipe);
    }
  }

  return {
    recipes,

    total,
  };
}


/* =========================================================
   PUBLIC FILTER OPTIONS
========================================================= */

export async function getPublicRecipeFilterOptions():
  Promise<PublicRecipeFilterOptions> {
  const supabase = await createClient();

  const [
    categoriesResult,
    recipeTypesResult,
    tagsResult,
  ] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug")
      .order("name", {
        ascending: true,
      }),

    supabase
      .from("recipe_types")
      .select("id, name, slug")
      .order("name", {
        ascending: true,
      }),

    supabase
      .from("tags")
      .select("id, name, slug")
      .order("name", {
        ascending: true,
      }),
  ]);

  if (
    categoriesResult.error

    || recipeTypesResult.error

    || tagsResult.error
  ) {
    console.error(
      "GET PUBLIC RECIPE FILTER OPTIONS ERROR",
    );

    throw new Error(
      "No se pudieron cargar los filtros de recetas.",
    );
  }

  return {
    categories: (
      categoriesResult.data ?? []
    ) as PublicRecipeFilterOption[],

    recipeTypes: (
      recipeTypesResult.data ?? []
    ) as PublicRecipeFilterOption[],

    tags: (
      tagsResult.data ?? []
    ) as PublicRecipeFilterOption[],
  };
}
