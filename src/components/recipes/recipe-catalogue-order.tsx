"use client";

import type { PublicRecipeOrder } from "@/types/public-recipe-filters";

export function RecipeCatalogueOrder({ order }: { order: PublicRecipeOrder }) {
  return (
    <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:ml-auto sm:w-auto sm:flex-nowrap">
      <label htmlFor="recipe-order" className="shrink-0 text-sm font-semibold text-foreground">
        Ordenar por
      </label>
      <span id="recipe-order-hint" className="sr-only">
        Al cambiar el orden, se aplican los filtros seleccionados y se actualizan los resultados.
      </span>
      <select
        id="recipe-order"
        name="order"
        form="recipe-catalogue-filters"
        defaultValue={order}
        aria-describedby="recipe-order-hint"
        className="cocihub-field min-w-0 flex-1 sm:w-auto! sm:flex-none"
        onChange={event => event.currentTarget.form?.requestSubmit()}
      >
        <option value="featured">Destacadas primero</option>
        <option value="newest">Más recientes</option>
        <option value="oldest">Más antiguas</option>
        <option value="title-asc">Título A–Z</option>
        <option value="title-desc">Título Z–A</option>
        <option value="time-asc">Menor tiempo</option>
        <option value="time-desc">Mayor tiempo</option>
      </select>
    </div>
  );
}
