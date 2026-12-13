import type { Metadata } from "next";

import Link from "next/link";

import {
  Container,
} from "@/components/layout/container";

import {
  RecipeCard,
} from "@/components/recipes/recipe-card";

import {
  RecipeFilters,
} from "@/components/recipes/recipe-filters";

import {
  getPublicRecipeFilterOptions,
  isPublicRecipeSearchWithinLimits,
  PUBLIC_RECIPE_MAX_OFFSET,
  PUBLIC_RECIPE_PAGE_SIZE,
  searchPublishedRecipePage,
} from "@/services/recipes/public-recipe-list-service";

import {
  getRecipeRatingSummaries,
} from "@/services/recipes/recipe-rating-service";

import type {
  PublicRecipeDifficulty,
} from "@/types/public-recipe";

import type {
  PublicRecipeFilters,
  PublicRecipeOrder,
} from "@/types/public-recipe-filters";


export const metadata: Metadata = {
  title: "Recetas",

  description:
    "Descubre las recetas publicadas en CociHub.",
};


type RecipesPageProps = {
  searchParams: Promise<{
    search?: string | string[];

    category?: string | string[];

    type?: string | string[];

    difficulty?: string | string[];

    tag?: string | string[];

    order?: string | string[];

    page?: string | string[];
  }>;
};


/* =========================================================
   SEARCH PARAMETER PARSING
========================================================= */

function getFirstParam(
  value: string | string[] | undefined,
): string {
  return Array.isArray(value)
    ? value[0] ?? ""
    : value ?? "";
}


function parseDifficulty(
  value: string,
): PublicRecipeDifficulty | "" {
  if (
    value === "easy"

    || value === "medium"

    || value === "hard"
  ) {
    return value;
  }

  return "";
}


function parseOrder(
  value: string,
): PublicRecipeOrder {
  const validOrders: PublicRecipeOrder[] = [
    "featured",

    "newest",

    "oldest",

    "title-asc",

    "title-desc",

    "time-asc",

    "time-desc",
  ];

  return validOrders.includes(
    value as PublicRecipeOrder,
  )
    ? value as PublicRecipeOrder
    : "featured";
}


function parsePage(
  value: string,
): number {
  if (!/^[1-9]\d*$/.test(value)) {
    return 1;
  }

  const page = Number(value);

  if (
    !Number.isSafeInteger(page)

    || page < 1

    || page >
      Math.floor(
        PUBLIC_RECIPE_MAX_OFFSET
          / PUBLIC_RECIPE_PAGE_SIZE,
      ) + 1
  ) {
    return 1;
  }

  return page;
}


/* =========================================================
   FILTER-PRESERVING PAGINATION URL
========================================================= */

function buildPageHref(
  filters: PublicRecipeFilters,

  page: number,
): string {
  const params = new URLSearchParams();

  if (filters.search) {
    params.set("search", filters.search);
  }

  if (filters.category) {
    params.set("category", filters.category);
  }

  if (filters.recipeType) {
    params.set("type", filters.recipeType);
  }

  if (filters.difficulty) {
    params.set("difficulty", filters.difficulty);
  }

  if (filters.tag) {
    params.set("tag", filters.tag);
  }

  if (filters.order !== "featured") {
    params.set("order", filters.order);
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();

  return query
    ? `/recipes?${query}`
    : "/recipes";
}


/* =========================================================
   PAGINATION COMPONENT
========================================================= */

function RecipePagination({
  filters,

  currentPage,

  totalPages,
}: {
  filters: PublicRecipeFilters;

  currentPage: number;

  totalPages: number;
}) {
  if (
    totalPages <= 1

    || currentPage > totalPages
  ) {
    return null;
  }

  const linkClass =
    "inline-flex min-h-11 items-center justify-center "
    + "rounded-xl border border-border bg-surface px-4 "
    + "text-sm font-semibold text-foreground "
    + "transition hover:border-brand/40 hover:text-brand "
    + "focus-visible:outline-2 focus-visible:outline-brand";

  return (
    <nav
      aria-label="Paginación de recetas"
      className="mt-10 flex flex-wrap items-center justify-center gap-3"
    >
      {currentPage > 1 ? (
        <Link
          href={buildPageHref(
            filters,
            currentPage - 1,
          )}
          prefetch={false}
          rel="prev"
          className={linkClass}
        >
          Anterior
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="min-h-11 rounded-xl border border-border px-4 py-2.5 text-sm text-muted-foreground opacity-60"
        >
          Anterior
        </span>
      )}

      <span
        aria-current="page"
        className="px-3 text-sm font-medium text-muted-foreground"
      >
        Página {currentPage} de {totalPages}
      </span>

      {currentPage < totalPages ? (
        <Link
          href={buildPageHref(
            filters,
            currentPage + 1,
          )}
          prefetch={false}
          rel="next"
          className={linkClass}
        >
          Siguiente
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="min-h-11 rounded-xl border border-border px-4 py-2.5 text-sm text-muted-foreground opacity-60"
        >
          Siguiente
        </span>
      )}
    </nav>
  );
}


/* =========================================================
   PUBLIC RECIPES PAGE
========================================================= */

export default async function RecipesPage({
  searchParams,
}: RecipesPageProps) {
  const params = await searchParams;

  const filters: PublicRecipeFilters = {
    search: getFirstParam(
      params.search,
    ).trim(),

    category: getFirstParam(
      params.category,
    ),

    recipeType: getFirstParam(
      params.type,
    ),

    difficulty: parseDifficulty(
      getFirstParam(params.difficulty),
    ),

    tag: getFirstParam(
      params.tag,
    ),

    order: parseOrder(
      getFirstParam(params.order),
    ),
  };

  const currentPage = parsePage(
    getFirstParam(params.page),
  );

  const offset =
    (currentPage - 1)
    * PUBLIC_RECIPE_PAGE_SIZE;

  const invalidSearch =
    !isPublicRecipeSearchWithinLimits(filters);

  const [
    result,
    filterOptions,
  ] = await Promise.all([
    invalidSearch
      ? Promise.resolve({
          recipes: [],
          total: 0,
        })
      : searchPublishedRecipePage(
          filters,
          {
            pageSize: PUBLIC_RECIPE_PAGE_SIZE,

            offset,
          },
        ),

    getPublicRecipeFilterOptions(),
  ]);

  const ratingSummaries =
    await getRecipeRatingSummaries(
      result.recipes.map(
        recipe => recipe.id,
      ),
    );

  const totalPages = Math.max(
    1,
    Math.ceil(
      result.total / PUBLIC_RECIPE_PAGE_SIZE,
    ),
  );

  const pageOutOfRange =
    currentPage > totalPages;

  const hasActiveFilters = Boolean(
    filters.search

    || filters.category

    || filters.recipeType

    || filters.difficulty

    || filters.tag

    || filters.order !== "featured",
  );

  return (
    <main className="min-h-screen py-12 md:py-16">
      <Container>
        <header className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand">
            CociHub
          </p>

          <h1 className="mt-3 font-serif text-4xl font-bold tracking-tight text-foreground md:text-5xl">
            Recetas
          </h1>

          <p className="mt-4 text-lg leading-8 text-muted-foreground">
            Descubre recetas,
            encuentra inspiración
            y guarda nuevas ideas
            para disfrutar
            cocinando.
          </p>
        </header>

        <RecipeFilters
          filters={filters}
          options={filterOptions}
        />

        {!invalidSearch && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-muted-foreground">
              <p>
                {result.total === 1
                  ? "1 receta encontrada"
                  : `${result.total} recetas encontradas`}
              </p>

              {result.recipes.length > 0 && (
                <p className="mt-1 text-xs">
                  Mostrando {offset + 1}–{
                    offset + result.recipes.length
                  } de {result.total}
                </p>
              )}
            </div>

            {hasActiveFilters ? (
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-brand">
                Filtros activos
              </p>
            ) : null}
          </div>
        )}

        {invalidSearch ? (
          <section className="cocihub-state-panel mt-6 px-6 py-16 text-center">
            <span aria-hidden="true" className="cocihub-state-icon cocihub-feedback--warning mx-auto mb-4 size-14 text-2xl font-semibold">!</span>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              Búsqueda no válida
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              Acorta el texto de búsqueda o revisa
              los filtros seleccionados.
            </p>

            <Link
              href="/recipes"
              className="mt-5 inline-flex font-semibold text-brand hover:underline"
            >
              Limpiar búsqueda y filtros
            </Link>
          </section>
        ) : pageOutOfRange ? (
          <section className="cocihub-state-panel mt-6 px-6 py-16 text-center">
            <span aria-hidden="true" className="cocihub-state-icon cocihub-feedback--info mx-auto mb-4 size-14 text-2xl font-semibold">i</span>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              Esta página no está disponible
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              El número de resultados puede haber cambiado.
              Vuelve a una página disponible.
            </p>

            <Link
              href={buildPageHref(
                filters,
                totalPages,
              )}
              prefetch={false}
              className="mt-5 inline-flex font-semibold text-brand hover:underline"
            >
              Volver a los resultados
            </Link>
          </section>
        ) : result.recipes.length > 0 ? (
          <>
            <section
              aria-label="Listado de recetas"
              className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3"
            >
              {result.recipes.map(recipe => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  ratingSummary={
                    ratingSummaries[recipe.id]
                    ?? null
                  }
                />
              ))}
            </section>

            <RecipePagination
              filters={filters}
              currentPage={currentPage}
              totalPages={totalPages}
            />
          </>
        ) : (
          <section className="cocihub-state-panel mt-6 px-6 py-16 text-center">
            <span aria-hidden="true" className="cocihub-state-icon cocihub-feedback--empty mx-auto mb-4 size-14"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-7"><path d="M6 13a5 5 0 0 1 1-9 5 5 0 0 1 10 0 5 5 0 0 1 1 9v7H6z"/><path d="M6 17h12"/></svg></span>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              {hasActiveFilters
                ? "No encontramos recetas"
                : "Todavía no hay recetas publicadas"}
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              {hasActiveFilters
                ? "Prueba a cambiar o eliminar alguno de los filtros."
                : "En cuanto haya recetas disponibles, aparecerán aquí."}
            </p>
          </section>
        )}
      </Container>
    </main>
  );
}
