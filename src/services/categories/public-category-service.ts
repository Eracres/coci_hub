import { cache } from "react";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { searchPublishedRecipes } from "@/services/recipes/public-recipe-list-service";
import type { PublicCategoryDetail, PublicCategorySummary } from "@/types/public-category";

type CategoryRow = { id: string; name: string; slug: string };

const categorySummariesSchema = z.array(z.object({
  id: z.string().min(1),
  name: z.string(),
  slug: z.string().min(1),
  recipe_count: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
}).strict());

export async function getPublicCategories(): Promise<PublicCategorySummary[]> {
  let payload: unknown;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_public_category_summaries");
    if (error) throw new Error("Category summaries RPC failed");
    payload = data;
  } catch {
    console.error("PUBLIC CATEGORY SUMMARIES RPC ERROR");
    throw new Error("No se pudieron cargar las categorías.");
  }

  const parsed = categorySummariesSchema.safeParse(payload);
  if (!parsed.success || new Set(parsed.data.map(row => row.id)).size !== parsed.data.length) {
    throw new Error("La respuesta de categorías no es válida.");
  }
  return parsed.data.map(row => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    recipeCount: row.recipe_count,
  }));
}

async function loadPublicCategoryBySlug(
  slug: string,
): Promise<
  PublicCategoryDetail | null
> {
  const supabase =
    await createClient();


  const {
    data,
    error,
  } =
    await supabase
      .from(
        "categories",
      )
      .select(
        `
          id,
          name,
          slug
        `,
      )
      .eq(
        "slug",
        slug,
      )
      .maybeSingle();


  if (error) {
    console.error(
      "GET PUBLIC CATEGORY BY SLUG ERROR:",
      error,
    );


    throw new Error(
      "No se pudo cargar la categoría.",
    );
  }


  if (!data) {
    return null;
  }


  const category =
    data as CategoryRow;


  const result =
    await searchPublishedRecipes(
      {
        search:
          "",

        category:
          category.slug,

        recipeType:
          "",

        difficulty:
          "",

        tag:
          "",

        order:
          "featured",
      },
    );


  return {
    category: {
      id:
        category.id,

      name:
        category.name,

      slug:
        category.slug,

      recipeCount:
        result.total,
    },

    recipes:
      result.recipes,

    total:
      result.total,
  };
}

// React request-scoped memoization: shared by metadata and page rendering.
export const getPublicCategoryBySlug = cache(loadPublicCategoryBySlug);
