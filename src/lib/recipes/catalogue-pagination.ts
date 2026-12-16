import type { PublicRecipeFilters } from "@/types/public-recipe-filters";

// Keep the catalogue's accepted invalid-page fallback and database offset limit.
export function parseCataloguePage(value: string, size: number, maxOffset: number): number {
  if (!/^[1-9]\d*$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 && page <= Math.floor(maxOffset / size) + 1
    ? page
    : 1;
}

export function buildCataloguePageHref(filters: PublicRecipeFilters, page: number): string {
  const params = new URLSearchParams();

  if (filters.search) params.set("search", filters.search);
  if (filters.category) params.set("category", filters.category);
  if (filters.recipeType) params.set("type", filters.recipeType);
  if (filters.difficulty) params.set("difficulty", filters.difficulty);
  if (filters.tag) params.set("tag", filters.tag);
  if (filters.order !== "featured") params.set("order", filters.order);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `/recipes?${query}` : "/recipes";
}
