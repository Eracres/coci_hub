// Pure category pagination helpers; no database, session or browser access.
export function parseCategoryPage(raw: string | string[] | undefined, size: number, maxOffset: number): number | null {
  if (raw === undefined) return 1;
  if (typeof raw !== "string" || !/^[1-9]\d{0,15}$/.test(raw)) return null;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page <= Math.floor(maxOffset / size) + 1 ? page : null;
}

export function categoryPageWindow(page: number, last: number): (number | "gap")[] {
  const numbers = [...new Set([1, last, page - 1, page, page + 1])]
    .filter(n => n >= 1 && n <= last).sort((a,b) => a-b);
  const result: (number | "gap")[] = [];
  for (const n of numbers) {
    const previous = result.at(-1);
    if (typeof previous === "number" && n - previous > 1) result.push("gap");
    result.push(n);
  }
  return result;
}

export function categoryPageBounds(total: number, page: number, length: number, size: number, maxOffset: number) {
  const offset = (page - 1) * size;
  const actualPages = Math.max(1, Math.ceil(total / size));
  const last = Math.min(actualPages, Math.floor(maxOffset / size) + 1);
  return { offset, last, actualPages, outOfRange: page > last,
    start: length ? offset + 1 : 0, end: length ? offset + length : 0 };
}

export function splitCategoryRecipes<T extends { id: string; featured: boolean }>(recipes: T[], page: number) {
  const featuredRecipe = page === 1 ? (recipes.find(recipe => recipe.featured) ?? recipes[0] ?? null) : null;
  return { featuredRecipe, remainingRecipes: featuredRecipe ? recipes.filter(recipe => recipe.id !== featuredRecipe.id) : recipes };
}
