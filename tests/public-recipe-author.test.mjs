import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";

const SERVICE =
  "src/services/recipes/public-recipe-author-service.ts";

const ATTRIBUTION =
  "src/components/recipes/recipe-author-attribution.tsx";

const SUMMARY =
  "src/components/recipes/recipe-rating-summary.tsx";

const RECIPE =
  "00000000-0000-4000-8000-000000000001";

const AVATAR =
  "00000000-0000-4000-8000-000000000002/avatar-1796371200000.webp";

const PUBLIC_URL =
  "https://example.invalid/storage/v1/object/public/profile-avatars/" +
  AVATAR;


function load(path, imports) {
  const compiled = ts.transpileModule(
    readFileSync(path, "utf8"),
    {
      fileName: path,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    },
  ).outputText;

  const testModule = { exports: {} };

  const require = name => {
    assert.ok(
      Object.hasOwn(imports, name),
      "Unexpected dependency: " + name,
    );

    return imports[name];
  };

  new Function(
    "require",
    "module",
    "exports",
    "console",
    compiled,
  )(
    require,
    testModule,
    testModule.exports,
    { ...console, error() {} },
  );

  return testModule.exports;
}


function fixtures(data, error = null, reject = false) {
  const calls = [];

  const client = {
    async rpc(name, parameters) {
      calls.push({
        type: "rpc",
        name,
        parameters,
      });

      if (reject) {
        throw new Error("Connection unavailable");
      }

      return {
        data,
        error,
      };
    },

    storage: {
      from(bucket) {
        calls.push({
          type: "bucket",
          bucket,
        });

        return {
          getPublicUrl(path) {
            calls.push({
              type: "avatar",
              path,
            });

            return {
              data: {
                publicUrl: PUBLIC_URL,
              },
            };
          },
        };
      },
    },
  };

  const service = load(SERVICE, {
    "server-only": {},

    "@/lib/supabase/server": {
      createClient: async () => client,
    },
  });

  return {
    service,
    calls,
  };
}


test("AUTHOR-A01 - Exact RPC and public avatar delivery", async () => {
  const f = fixtures([
    {
      author_display_name: "  Laura Cocina  ",
      author_avatar_path: AVATAR,
    },
  ]);

  const result =
    await f.service.getPublishedRecipeAuthor(RECIPE);

  assert.deepEqual(result, {
    displayName: "Laura Cocina",
    avatarUrl: PUBLIC_URL,
  });

  assert.deepEqual(f.calls, [
    {
      type: "rpc",
      name: "get_published_recipe_author",
      parameters: {
        p_recipe_id: RECIPE,
      },
    },
    {
      type: "bucket",
      bucket: "profile-avatars",
    },
    {
      type: "avatar",
      path: AVATAR,
    },
  ]);
});


test("AUTHOR-A02 - Missing avatar does not access Storage", async () => {
  const f = fixtures([
    {
      author_display_name: "Laura Cocina",
      author_avatar_path: null,
    },
  ]);

  assert.deepEqual(
    await f.service.getPublishedRecipeAuthor(RECIPE),
    {
      displayName: "Laura Cocina",
      avatarUrl: null,
    },
  );

  assert.equal(f.calls.length, 1);
});


test("AUTHOR-A03 - Invalid avatar paths are rejected", async () => {
  for (const path of [
    "https://example.invalid/avatar.png",
    "../avatar.png",
    "private/hero.webp",
    AVATAR + "?token=secret",
    AVATAR + "\n",
    AVATAR.replace(".webp", ".svg"),
  ]) {
    const f = fixtures([
      {
        author_display_name: "Laura Cocina",
        author_avatar_path: path,
      },
    ]);

    const result =
      await f.service.getPublishedRecipeAuthor(RECIPE);

    assert.equal(result.avatarUrl, null);
    assert.equal(f.calls.length, 1);
  }
});


test("AUTHOR-A04 - Empty or malformed author results", async () => {
  for (const data of [
    null,
    [],
    [null],
    {},
    [{}, {}],
  ]) {
    const f = fixtures(data);

    assert.equal(
      await f.service.getPublishedRecipeAuthor(RECIPE),
      null,
    );
  }
});


test("AUTHOR-A05 - RPC and connection errors fail safely", async () => {
  for (const f of [
    fixtures(null, { code: "42501" }),
    fixtures(null, null, true),
  ]) {
    assert.equal(
      await f.service.getPublishedRecipeAuthor(RECIPE),
      null,
    );

    assert.equal(f.calls.length, 1);
  }
});


test("AUTHOR-A06 - Default name and minimal public result", async () => {
  const f = fixtures([
    {
      author_display_name: "   ",
      author_avatar_path: null,
      role: "admin",
      email: "private@example.invalid",
    },
  ]);

  const result =
    await f.service.getPublishedRecipeAuthor(RECIPE);

  assert.deepEqual(result, {
    displayName: "Usuario de CociHub",
    avatarUrl: null,
  });
});


const attribution = load(ATTRIBUTION, {
  react: React,
  "react/jsx-runtime": jsxRuntime,

  "next/image": function MockImage({
    unoptimized,
    ...props
  }) {
    assert.equal(
      unoptimized,
      true,
      "Author avatar must bypass shared image optimization",
    );

    return React.createElement("img", props);
  },
});


test("AUTHOR-A07 - Initials and author label render correctly", () => {
  const html = renderToStaticMarkup(
    React.createElement(
      attribution.RecipeAuthorAttribution,
      {
        displayName: "Laura Cocina",
        avatarUrl: null,
      },
    ),
  );

  assert.match(html, /Compartida por/);
  assert.match(html, /Laura Cocina/);
  assert.match(html, />LC<\/span>/);
  assert.doesNotMatch(html, /<img\b/);
});


test("AUTHOR-A08 - Local avatar renders correctly", () => {
  const html = renderToStaticMarkup(
    React.createElement(
      attribution.RecipeAuthorAttribution,
      {
        displayName: "Laura Cocina",
        avatarUrl: PUBLIC_URL,
      },
    ),
  );

  assert.match(html, /<img\b/);
  assert.ok(html.includes(PUBLIC_URL));
  assert.match(html, /Laura Cocina/);
  assert.match(html, /alt=""/);
});


test("AUTHOR-A09 - Attribution precedes unchanged ratings", async () => {
  let ratingProps;
  const calls = [];

  const summary = load(SUMMARY, {
    "react/jsx-runtime": jsxRuntime,

    "@/components/recipes/recipe-author-attribution":
      attribution,

    "@/components/recipes/recipe-rating-control": {
      RecipeRatingControl(props) {
        ratingProps = props;

        return React.createElement(
          "div",
          null,
          "Rating control",
        );
      },
    },

    "@/services/recipes/public-recipe-author-service": {
      async getPublishedRecipeAuthor(id) {
        calls.push(["author", id]);

        return {
          displayName: "Laura Cocina",
          avatarUrl: null,
        };
      },
    },

    "@/services/recipes/recipe-rating-service": {
      async getRecipeRatingSummary(id) {
        calls.push(["rating", id]);

        return {
          ratingCount: 7,
          averageRating: 4.5,
          currentUserRating: 5,
          isAuthenticated: true,
        };
      },
    },
  });

  const html = renderToStaticMarkup(
    await summary.RecipeRatingSummary({
      recipeId: RECIPE,
    }),
  );

  assert.ok(html.includes("Compartida por"));
  assert.ok(html.includes("Rating control"));

  assert.ok(
    html.indexOf("Compartida por") <
    html.indexOf("Rating control"),
  );

  assert.deepEqual(ratingProps, {
    recipeId: RECIPE,
    ratingCount: 7,
    averageRating: 4.5,
    currentUserRating: 5,
    isAuthenticated: true,
  });

  assert.deepEqual(calls, [
    ["rating", RECIPE],
    ["author", RECIPE],
  ]);
});


test("AUTHOR-A10 - Ratings remain available without attribution", async () => {
  const summary = load(SUMMARY, {
    "react/jsx-runtime": jsxRuntime,

    "@/components/recipes/recipe-author-attribution":
      attribution,

    "@/components/recipes/recipe-rating-control": {
      RecipeRatingControl() {
        return React.createElement(
          "div",
          null,
          "Rating control",
        );
      },
    },

    "@/services/recipes/public-recipe-author-service": {
      async getPublishedRecipeAuthor() {
        return null;
      },
    },

    "@/services/recipes/recipe-rating-service": {
      async getRecipeRatingSummary() {
        return {
          ratingCount: 0,
          averageRating: null,
          currentUserRating: null,
          isAuthenticated: false,
        };
      },
    },
  });

  const html = renderToStaticMarkup(
    await summary.RecipeRatingSummary({
      recipeId: RECIPE,
    }),
  );

  assert.match(html, /Rating control/);
  assert.doesNotMatch(html, /Compartida por/);
});
