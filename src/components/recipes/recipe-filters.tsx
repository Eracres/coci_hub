import { SlidersHorizontal, X } from "lucide-react";

import { RecipeSearchAutocomplete } from "@/components/recipes/recipe-search-autocomplete";
import type {
  PublicRecipeFilterOptions,
  PublicRecipeFilters,
} from "@/types/public-recipe-filters";

type RecipeFiltersProps = {
  filters: PublicRecipeFilters;
  options: PublicRecipeFilterOptions;
};

export function RecipeFilters({ filters, options }: RecipeFiltersProps) {
  return (
    <>
      <form
        id="recipe-catalogue-filters"
        action="/recipes"
        method="get"
        role="search"
        aria-label="Buscar y filtrar recetas"
        className="mt-6"
      >
        <RecipeSearchAutocomplete
          key={filters.search}
          initialQuery={filters.search}
          embedded
        />

        <div
          role="group"
          aria-label="Filtros de recetas"
          className="mt-5 grid items-end gap-3 min-[400px]:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
        >
          <div className="min-w-0">
            <label htmlFor="recipe-category" className="text-xs font-semibold text-foreground">
              Categoría
            </label>
            <select
              id="recipe-category"
              name="category"
              defaultValue={filters.category}
              className="cocihub-field mt-1.5"
            >
              <option value="">Todas</option>
              {options.categories.map(category => (
                <option key={category.id} value={category.slug}>{category.name}</option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="recipe-type" className="text-xs font-semibold text-foreground">
              Tipo
            </label>
            <select
              id="recipe-type"
              name="type"
              defaultValue={filters.recipeType}
              className="cocihub-field mt-1.5"
            >
              <option value="">Todos</option>
              {options.recipeTypes.map(recipeType => (
                <option key={recipeType.id} value={recipeType.slug}>{recipeType.name}</option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="recipe-difficulty" className="text-xs font-semibold text-foreground">
              Dificultad
            </label>
            <select
              id="recipe-difficulty"
              name="difficulty"
              defaultValue={filters.difficulty}
              className="cocihub-field mt-1.5"
            >
              <option value="">Todas</option>
              <option value="easy">Fácil</option>
              <option value="medium">Media</option>
              <option value="hard">Difícil</option>
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="recipe-tag" className="text-xs font-semibold text-foreground">
              Etiqueta
            </label>
            <select
              id="recipe-tag"
              name="tag"
              defaultValue={filters.tag}
              className="cocihub-field mt-1.5"
            >
              <option value="">Todas</option>
              {options.tags.map(tag => (
                <option key={tag.id} value={tag.slug}>{tag.name}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 min-[400px]:col-span-2 lg:col-span-1">
            <button type="submit" className="cocihub-button cocihub-button--outline">
              <SlidersHorizontal className="size-4 shrink-0" aria-hidden="true" />
              Aplicar filtros
            </button>
            <button
              type="submit"
              form="recipe-catalogue-clear"
              className="cocihub-button cocihub-button--tertiary"
              aria-label="Limpiar búsqueda y filtros"
            >
              <X className="size-4 shrink-0" aria-hidden="true" />
              Limpiar
            </button>
          </div>
        </div>
      </form>
      {/* A separate empty GET form clears applied filters and unsaved edits alike. */}
      <form id="recipe-catalogue-clear" action="/recipes" method="get" />
    </>
  );
}
