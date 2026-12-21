import { TrafficPageView } from "@/components/analytics/traffic-page-view";
import type { Metadata } from "next";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, ArrowRight, ChefHat, Info, SearchX } from "lucide-react";
import {
  categoryPageBounds,
  categoryPageWindow,
} from "@/lib/recipes/category-pagination";
import {
  buildCataloguePageHref,
  parseCataloguePage,
} from "@/lib/recipes/catalogue-pagination";

import {
  Container,
} from "@/components/layout/container";

import {
  RecipeCard,
} from "@/components/recipes/recipe-card";

import {
  RecipeFilters,
} from "@/components/recipes/recipe-filters";
import { RecipeCatalogueOrder } from "@/components/recipes/recipe-catalogue-order";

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


/* =========================================================
   PAGINATION COMPONENT
========================================================= */

function RecipePagination({
  filters,
  currentPage,
  totalPages,
  capped,
}: {
  filters: PublicRecipeFilters;
  currentPage: number;
  totalPages: number;
  capped: boolean;
}) {
  if (totalPages <= 1 || currentPage > totalPages) return null;

  const href = (page: number) => `${buildCataloguePageHref(filters, page)}#resultados-recetas`;
  const linkClass = "cocihub-button cocihub-button--outline";
  const disabledClass = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm text-muted-foreground opacity-60";

  return (
    <div className="mt-10">
      <nav aria-label="Paginación de recetas" className="flex flex-wrap items-center justify-center gap-2">
        {currentPage > 1 ? (
          <Link href={href(currentPage - 1)} prefetch={false} rel="prev" className={linkClass}>
            <ArrowLeft className="size-4" aria-hidden="true" /> Anterior
          </Link>
        ) : (
          <span aria-disabled="true" className={disabledClass}>
            <ArrowLeft className="size-4" aria-hidden="true" /> Anterior
          </span>
        )}

        {categoryPageWindow(currentPage, totalPages).map((number, index) => number === "gap" ? (
          <span key={`gap-${index}`} className="px-1 text-muted-foreground" aria-hidden="true">…</span>
        ) : number === currentPage ? (
          <span key={number} aria-current="page" className="cocihub-button cocihub-button--primary min-w-11" style={{ cursor: "default" }}>
            <span className="sr-only">Página </span>{number}<span className="sr-only">, actual</span>
          </span>
        ) : (
          <Link key={number} href={href(number)} prefetch={false} aria-label={`Página ${number}`} className={linkClass}>
            {number}
          </Link>
        ))}

        {currentPage < totalPages ? (
          <Link href={href(currentPage + 1)} prefetch={false} rel="next" className={linkClass}>
            Siguiente <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <span aria-disabled="true" className={disabledClass}>
            Siguiente <ArrowRight className="size-4" aria-hidden="true" />
          </span>
        )}
      </nav>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        Página {currentPage} de {totalPages}{capped ? " disponibles mediante paginación" : ""}
      </p>
    </div>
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

  const currentPage = parseCataloguePage(
    getFirstParam(params.page),
    PUBLIC_RECIPE_PAGE_SIZE,
    PUBLIC_RECIPE_MAX_OFFSET,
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

  const pagination = categoryPageBounds(
    result.total,
    currentPage,
    result.recipes.length,
    PUBLIC_RECIPE_PAGE_SIZE,
    PUBLIC_RECIPE_MAX_OFFSET,
  );

  const hasSearchCriteria = Boolean(
    filters.search || filters.category || filters.recipeType || filters.difficulty || filters.tag,
  );

  return (
    <main className="min-h-screen py-12 md:py-16">
      <TrafficPageView kind="recipe_index" />
      <Container>
        <header className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand">
            Recetario CociHub
          </p>

          <h1 className="mt-3 font-serif text-4xl font-bold tracking-tight text-foreground md:text-5xl">
            ¿Qué cocinamos hoy?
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
          key={JSON.stringify(filters)}
          filters={filters}
          options={filterOptions}
        />

        <div id="resultados-recetas" className="mt-8 flex scroll-mt-24 flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
          {!invalidSearch ? (
            <div className="min-w-0">
              <h2 className="font-serif text-2xl font-bold text-foreground">
                {result.total === 1
                  ? "1 receta encontrada"
                  : `${result.total} recetas encontradas`}
              </h2>
              {result.recipes.length > 0 && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Mostrando {pagination.start}–{pagination.end} de {result.total}
                </p>
              )}
            </div>
          ) : null}
          <RecipeCatalogueOrder key={filters.order} order={filters.order} />
        </div>

        {invalidSearch ? (
          <section className="cocihub-state-panel mt-6 px-6 py-16 text-center">
            <span aria-hidden="true" className="cocihub-state-icon cocihub-feedback--warning mx-auto mb-4 size-14"><AlertTriangle className="size-7" aria-hidden="true" /></span>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              Búsqueda no válida
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              Acorta el texto de búsqueda o revisa
              los filtros seleccionados.
            </p>

            <Link
              href="/recipes"
              className="mt-6 cocihub-button cocihub-button--primary"
            >
              Limpiar búsqueda y filtros
            </Link>
          </section>
        ) : pagination.outOfRange ? (
          <section className="cocihub-state-panel mt-6 px-6 py-16 text-center">
            <span aria-hidden="true" className="cocihub-state-icon cocihub-feedback--info mx-auto mb-4 size-14"><Info className="size-7" aria-hidden="true" /></span>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              Esta página no está disponible
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              El número de resultados puede haber cambiado.
              Vuelve a una página disponible.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={`${buildCataloguePageHref(filters, pagination.last)}#resultados-recetas`}
                prefetch={false}
                className="cocihub-button cocihub-button--primary"
              >
                Volver a los resultados
              </Link>
              {pagination.last > 1 ? (
                <Link
                  href={`${buildCataloguePageHref(filters, 1)}#resultados-recetas`}
                  prefetch={false}
                  className="cocihub-button cocihub-button--outline"
                >
                  Primera página
                </Link>
              ) : null}
              {hasSearchCriteria ? (
                <Link href="/recipes" className="cocihub-button cocihub-button--outline">
                  Limpiar búsqueda y filtros
                </Link>
              ) : null}
            </div>
          </section>
        ) : result.recipes.length > 0 ? (
          <>
            <section
              aria-label="Listado de recetas"
              className="mt-6 cocihub-catalogue-grid"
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
              totalPages={pagination.last}
              capped={pagination.actualPages > pagination.last}
            />
          </>
        ) : (
          <section className="cocihub-state-panel mt-6 px-6 py-16 text-center">
            <span aria-hidden="true" className="cocihub-state-icon cocihub-feedback--empty mx-auto mb-4 size-14">
              {hasSearchCriteria ? <SearchX className="size-7" aria-hidden="true" /> : <ChefHat className="size-7" aria-hidden="true" />}
            </span>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              {hasSearchCriteria
                ? "No encontramos recetas"
                : "Todavía no hay recetas publicadas"}
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              {hasSearchCriteria
                ? "Prueba a cambiar o eliminar alguno de los filtros."
                : "En cuanto haya recetas disponibles, aparecerán aquí."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {hasSearchCriteria ? (
                <Link href="/recipes" className="cocihub-button cocihub-button--primary">
                  Limpiar búsqueda y filtros
                </Link>
              ) : (
                <Link href="/categories" className="cocihub-button cocihub-button--outline">
                  Explorar categorías <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </section>
        )}
      </Container>
    </main>
  );
}
