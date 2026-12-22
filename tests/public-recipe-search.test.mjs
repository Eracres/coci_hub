import test from "node:test";

import assert from "node:assert/strict";

import { readFileSync } from "node:fs";

import ts from "typescript";

import * as zod from "zod";

import React from "react";

import * as jsxRuntime from "react/jsx-runtime";

import { renderToStaticMarkup } from "react-dom/server";


const SERVICE =
  "src/services/recipes/public-recipe-list-service.ts";

const DELIVERY =
  "src/lib/recipes/recipe-image-delivery.ts";

const ROUTE =
  "src/app/api/recipes/search-suggestions/route.ts";

const PAGE =
  "src/app/(public)/recipes/page.tsx";


const FILTERS = {
  search: "",

  category: "",

  recipeType: "",

  difficulty: "",

  tag: "",

  order: "featured",
};


function load(filename, imports = {}) {
  const compiled = ts.transpileModule(
    readFileSync(filename, "utf8"),
    {
      fileName: filename,

      compilerOptions: {
        target: ts.ScriptTarget.ES2022,

        module: ts.ModuleKind.CommonJS,

        jsx: ts.JsxEmit.ReactJSX,

        esModuleInterop: true,
      },
    },
  ).outputText;

  const testModule = {
    exports: {},
  };

  new Function(
    "require",
    "module",
    "exports",
    "console",
    compiled,
  )(
    name => {
      assert.ok(
        Object.hasOwn(imports, name),
        `Unexpected dependency: ${name}`,
      );

      return imports[name];
    },

    testModule,

    testModule.exports,

    {
      ...console,

      error() {},
    },
  );

  return testModule.exports;
}


const delivery = load(DELIVERY);


function recipeRow(index = 1) {
  const id =
    "00000000-0000-4000-8000-"
    + String(index).padStart(12, "0");

  return {
    id,

    title: `Receta ${index}`,

    slug: `receta-${index}`,

    short_description: "Receta sintética",

    image_path: `recipes/${id}/main.webp`,

    difficulty: "easy",

    base_servings: 4,

    preparation_minutes: 15,

    elaboration_minutes: 25,

    featured: false,

    published_at: "2026-01-01T12:00:00Z",
  };
}


function fixture(rows, customResponse) {
  const calls = [];

  const client = {
    async rpc(name, parameters) {
      calls.push({
        name,

        parameters,
      });

      if (customResponse) {
        return customResponse(
          parameters,
          calls.length,
        );
      }

      return {
        data: {
          total: rows.length,

          recipes: rows.slice(
            parameters.p_page_offset,

            parameters.p_page_offset
              + parameters.p_page_size,
          ),
        },

        error: null,
      };
    },

    from() {
      throw new Error(
        "Unexpected direct database query",
      );
    },
  };

  const service = load(SERVICE, {
    zod,

    "@/lib/supabase/server": {
      createClient: async () => client,
    },

    "@/lib/recipes/recipe-image-delivery":
      delivery,
  });

  return {
    service,

    calls,
  };
}


function routeFixture(service) {
  return load(ROUTE, {
    "next/server": {
      NextResponse: {
        json: (body, options) =>
          Response.json(body, options),
      },
    },

    "@/services/recipes/public-recipe-list-service":
      service,
  });
}


function searchRequest(query) {
  const url = new URL(
    "https://example.invalid/api/recipes/search-suggestions",
  );

  url.searchParams.set("q", query);

  return new Request(url);
}


/* =========================================================
   SEARCH SERVICE
========================================================= */

test("SEARCH-A01 - Exact RPC contract and protected card mapping", async () => {
  const row = recipeRow();

  const f = fixture([row]);

  const filters = {
    ...FILTERS,

    search: "Árroz",

    category: "tradicional",

    recipeType: "principal",

    difficulty: "easy",

    tag: "rapida",

    order: "time-asc",
  };

  const result =
    await f.service.searchPublishedRecipePage(
      filters,
    );

  assert.deepEqual(f.calls, [
    {
      name: "search_published_recipes",

      parameters: {
        p_search: "Árroz",

        p_category: "tradicional",

        p_recipe_type: "principal",

        p_difficulty: "easy",

        p_tag: "rapida",

        p_order: "time-asc",

        p_page_size: 24,

        p_page_offset: 0,
      },
    },
  ]);

  assert.equal(result.total, 1);

  assert.deepEqual(result.recipes[0], {
    id: row.id,

    title: row.title,

    slug: row.slug,

    shortDescription: row.short_description,

    imagePath: row.image_path,

    imageUrl: delivery.buildRecipeImageUrl(
      row.image_path,
    ),

    difficulty: "easy",

    baseServings: 4,

    preparationMinutes: 15,

    elaborationMinutes: 25,

    totalMinutes: 40,

    featured: false,

    publishedAt: row.published_at,
  });

  assert.ok(
    result.recipes[0].imageUrl.startsWith(
      "/api/recipe-images?",
    ),
  );
});


test("SEARCH-A02 - Bounded suggestions preserve the full total", async () => {
  const rows = Array.from(
    { length: 178 },

    (_, index) => recipeRow(index + 1),
  );

  const f = fixture(rows);

  const result =
    await f.service.searchPublishedRecipePage(
      FILTERS,
      {
        pageSize: 5,

        offset: 0,
      },
    );

  assert.equal(result.total, 178);

  assert.equal(result.recipes.length, 5);

  assert.equal(f.calls.length, 1);

  assert.equal(
    f.calls[0].parameters.p_page_size,
    5,
  );
});


test("SEARCH-A03 - Offset beyond 1000 and out-of-range pages", async () => {
  const rows = Array.from(
    { length: 1425 },

    (_, index) => recipeRow(index + 1),
  );

  const f = fixture(rows);

  const page =
    await f.service.searchPublishedRecipePage(
      FILTERS,
      {
        pageSize: 24,

        offset: 1000,
      },
    );

  assert.equal(page.total, 1425);

  assert.equal(page.recipes.length, 24);

  assert.equal(
    page.recipes[0].id,
    rows[1000].id,
  );

  const empty =
    await f.service.searchPublishedRecipePage(
      FILTERS,
      {
        pageSize: 24,

        offset: 2000,
      },
    );

  assert.equal(empty.total, 1425);

  assert.deepEqual(empty.recipes, []);

  assert.equal(f.calls.length, 2);
});


test("SEARCH-A04 - Invalid inputs never reach the database", async () => {
  const f = fixture([]);

  for (const pagination of [
    { pageSize: 0, offset: 0 },

    { pageSize: 101, offset: 0 },

    { pageSize: 24, offset: -1 },

    { pageSize: 24, offset: 2147483648 },

    { pageSize: 1.5, offset: 0 },
  ]) {
    await assert.rejects(
      f.service.searchPublishedRecipePage(
        FILTERS,
        pagination,
      ),

      /paginación/,
    );
  }

  for (const overrides of [
    { search: "a".repeat(513) },

    { category: "a".repeat(161) },

    { recipeType: "a".repeat(161) },

    { tag: "a".repeat(161) },

    { search: "a\u0000b" },
  ]) {
    await assert.rejects(
      f.service.searchPublishedRecipePage({
        ...FILTERS,

        ...overrides,
      }),

      /parámetros/,
    );
  }

  assert.equal(f.calls.length, 0);
});


test("SEARCH-A05 - Invalid response shapes and duplicate rows are rejected", async () => {
  const row = recipeRow();

  for (const data of [
    null,

    {
      total: -1,
      recipes: [],
    },

    {
      total: 1,
      recipes: [],
    },

    {
      total: 2,
      recipes: [row, row],
    },

    {
      total: 1,
      recipes: [
        {
          ...row,

          private_notes: "not public",
        },
      ],
    },

    {
      total: 1,
      recipes: [
        {
          ...row,

          difficulty: "invalid",
        },
      ],
    },
  ]) {
    const f = fixture(
      [],
      () => ({
        data,

        error: null,
      }),
    );

    await assert.rejects(
      f.service.searchPublishedRecipePage(
        FILTERS,
      ),

      /respuesta|inconsistente/,
    );
  }
});


test("SEARCH-A06 - Database failures are handled without exposing provider data", async () => {
  const marker =
    "SYNTHETIC_PRIVATE_ERROR";

  for (const responder of [
    () => ({
      data: null,

      error: {
        message: marker,
      },
    }),

    () => {
      throw new Error(marker);
    },
  ]) {
    const f = fixture([], responder);

    await assert.rejects(
      f.service.searchPublishedRecipePage(
        FILTERS,
      ),

      error => {
        assert.equal(
          error.message,
          "No se pudieron cargar las recetas.",
        );

        assert.ok(
          !error.message.includes(marker),
        );

        return true;
      },
    );
  }
});


test("SEARCH-A07 - Complete category compatibility beyond 1000 recipes", async () => {
  const rows = Array.from(
    { length: 1425 },

    (_, index) => recipeRow(index + 1),
  );

  const f = fixture(rows);

  const result =
    await f.service.searchPublishedRecipes({
      ...FILTERS,

      category: "tradicional",
    });

  assert.equal(result.total, 1425);

  assert.equal(result.recipes.length, 1425);

  assert.equal(f.calls.length, 15);

  assert.deepEqual(
    result.recipes.map(recipe => recipe.id),

    rows.map(row => row.id),
  );

  for (const [index, call] of f.calls.entries()) {
    assert.equal(
      call.parameters.p_page_size,
      100,
    );

    assert.equal(
      call.parameters.p_page_offset,
      index * 100,
    );

    assert.equal(
      call.parameters.p_category,
      "tradicional",
    );
  }
});


test("SEARCH-A08 - Category pagination rejects detected catalogue changes", async () => {
  const rows = Array.from(
    { length: 100 },

    (_, index) => recipeRow(index + 1),
  );

  const f = fixture(
    [],
    (_parameters, call) => ({
      data: call === 1
        ? {
            total: 101,

            recipes: rows,
          }
        : {
            total: 101,

            recipes: [rows[0]],
          },

      error: null,
    }),
  );

  await assert.rejects(
    f.service.searchPublishedRecipes(
      FILTERS,
    ),

    /catálogo ha cambiado/,
  );

  assert.equal(f.calls.length, 2);
});


/* =========================================================
   SEARCH SUGGESTIONS ENDPOINT
========================================================= */

test("SEARCH-A09 - Short and oversized suggestion queries", async () => {
  const f = fixture([]);

  const route = routeFixture(
    f.service,
  );

  const short = await route.GET(
    searchRequest("a"),
  );

  assert.equal(short.status, 200);

  assert.deepEqual(
    await short.json(),
    { results: [] },
  );

  const oversized = await route.GET(
    searchRequest("a".repeat(513)),
  );

  assert.equal(oversized.status, 400);

  assert.equal(
    oversized.headers.get("cache-control"),
    "no-store",
  );

  assert.equal(f.calls.length, 0);
});


test("SEARCH-A10 - Suggestions request exactly five rows", async () => {
  const f = fixture(
    Array.from(
      { length: 178 },

      (_, index) => recipeRow(index + 1),
    ),
  );

  const route = routeFixture(
    f.service,
  );

  const response = await route.GET(
    searchRequest("  ÁRROZ  "),
  );

  assert.equal(response.status, 200);

  const body = await response.json();

  assert.equal(body.total, 178);

  assert.equal(body.results.length, 5);

  assert.equal(f.calls.length, 1);

  assert.equal(
    f.calls[0].parameters.p_search,
    "ÁRROZ",
  );

  assert.equal(
    f.calls[0].parameters.p_page_size,
    5,
  );

  assert.deepEqual(
    Object.keys(body.results[0]).sort(),

    [
      "id",

      "title",

      "slug",

      "shortDescription",

      "imageUrl",

      "totalMinutes",

      "difficulty",
    ].sort(),
  );

  assert.equal(
    response.headers.get("cache-control"),
    "no-store",
  );
});


test("SEARCH-A11 - Suggestion endpoint failure preserves safe response", async () => {
  const f = fixture(
    [],
    () => ({
      data: null,

      error: {
        message: "SYNTHETIC_PRIVATE_ERROR",
      },
    }),
  );

  const route = routeFixture(
    f.service,
  );

  const response = await route.GET(
    searchRequest("arroz"),
  );

  assert.equal(response.status, 500);

  const body = await response.json();

  assert.deepEqual(body.results, []);

  assert.ok(
    !JSON.stringify(body).includes(
      "SYNTHETIC_PRIVATE_ERROR",
    ),
  );

  assert.equal(
    response.headers.get("cache-control"),
    "no-store",
  );
});


/* =========================================================
   SERVER PAGE PAGINATION
========================================================= */

test("SEARCH-A12 - Listing pagination preserves filters and limits rating requests", async () => {
  const rows = Array.from({ length: 73 }, (_, index) => recipeRow(index + 1));
  const f = fixture(rows);
  const ratingRequests = [], links = [], traffic = [], orders = [], filterProps = [];
  const Icon = () => null;
  const page = load(PAGE, {
    "react/jsx-runtime": jsxRuntime,
    "next/link": function MockLink({ href, children, prefetch, rel, ...props }) {
      if (href !== "/recipes") assert.equal(prefetch, false);
      links.push({ href, rel, label: props["aria-label"] });
      return React.createElement("a", { href, rel, ...props }, children);
    },
    // Explicit UI-only doubles; telemetry is never initialized in this test.
    "@/components/analytics/traffic-page-view": {
      TrafficPageView: ({ kind, contentId }) => { traffic.push({ kind, contentId }); return null; },
    },
    "lucide-react": { AlertTriangle: Icon, ArrowLeft: Icon, ArrowRight: Icon, ChefHat: Icon, Info: Icon, SearchX: Icon },
    "@/lib/recipes/category-pagination": load("src/lib/recipes/category-pagination.ts"),
    "@/lib/recipes/catalogue-pagination": load("src/lib/recipes/catalogue-pagination.ts"),
    "@/components/layout/container": { Container: ({ children }) => children },
    "@/components/recipes/recipe-card": {
      RecipeCard: ({ recipe }) => React.createElement("article", null, recipe.title),
    },
    "@/components/recipes/recipe-filters": {
      RecipeFilters: ({ filters }) => { filterProps.push(filters); return null; },
    },
    "@/components/recipes/recipe-catalogue-order": {
      RecipeCatalogueOrder: ({ order }) => { orders.push(order); return null; },
    },
    "@/services/recipes/public-recipe-list-service": {
      ...f.service,
      getPublicRecipeFilterOptions: async () => ({ categories: [], recipeTypes: [], tags: [] }),
    },
    "@/services/recipes/recipe-rating-service": {
      getRecipeRatingSummaries: async ids => { ratingRequests.push(ids); return {}; },
    },
  });
  const params = {
    search: "arroz", category: "tradicional", type: "principal",
    difficulty: "easy", tag: "rapida", order: "time-asc", page: "2",
  };
  const filters = { search: params.search, category: params.category, recipeType: params.type,
    difficulty: params.difficulty, tag: params.tag, order: params.order };
  const expectedRPC = offset => ({ name: "search_published_recipes", parameters: {
    p_search: params.search, p_category: params.category, p_recipe_type: params.type,
    p_difficulty: params.difficulty, p_tag: params.tag, p_order: params.order,
    p_page_size: 24, p_page_offset: offset,
  } });
  function assertPageLink(href, target) {
    const url = new URL(href, "https://example.invalid");
    assert.equal(url.origin, "https://example.invalid");
    assert.equal(url.pathname, "/recipes");
    assert.equal(url.hash, "#resultados-recetas");
    const expected = { ...params, page: String(target) };
    if (target === 1) delete expected.page;
    assert.deepEqual(Object.fromEntries(url.searchParams), expected);
    assert.equal([...url.searchParams].length, Object.keys(expected).length);
  }
  const element = await page.default({ searchParams: Promise.resolve(params) });
  const html = renderToStaticMarkup(element);
  assert.deepEqual(f.calls, [expectedRPC(24)]);
  assert.deepEqual(ratingRequests, [rows.slice(24, 48).map(row => row.id)]);
  assert.deepEqual(filterProps, [filters]);
  assert.deepEqual(orders, [params.order]);
  assert.deepEqual(traffic, [{ kind: "recipe_index", contentId: undefined }]);
  assert.ok(html.includes("Página 2 de 4"));
  assert.ok(html.includes("Mostrando 25–48 de 73"));
  assert.ok(html.includes('aria-current="page"'));
  assert.equal((html.match(/<article>/g) ?? []).length, 24);
  assert.deepEqual(links.map(link => link.rel ?? link.label), ["prev", "Página 1", "Página 3", "Página 4", "next"]);
  for (const [index, target] of [1, 1, 3, 4, 3].entries()) assertPageLink(links[index].href, target);

  links.length = 0;
  const outside = await page.default({ searchParams: Promise.resolve({ ...params, page: "1000" }) });
  const outsideHtml = renderToStaticMarkup(outside);
  assert.ok(outsideHtml.includes("Esta página no está disponible"));
  assert.equal((outsideHtml.match(/<article>/g) ?? []).length, 0);
  assert.deepEqual(f.calls, [expectedRPC(24), expectedRPC(23976)]);
  assert.deepEqual(ratingRequests, [rows.slice(24, 48).map(row => row.id), []]);
  assert.deepEqual(filterProps, [filters, filters]);
  assert.deepEqual(orders, [params.order, params.order]);
  assert.equal(links.length, 3); // Last page, first page, clear filters.
  assertPageLink(links[0].href, 4);
  assertPageLink(links[1].href, 1);
  assert.equal(links[2].href, "/recipes");
});
