import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const RECIPE =
  "79069dfa-9522-4f4c-ac59-f238766426e2";

const COMMENT =
  "00000000-0000-4000-8000-000000000001";

const RATING_LIMIT =
  "Has alcanzado el límite de 60 operaciones de valoración por hora. Inténtalo más tarde.";

const COMMENT_LIMIT =
  "Has alcanzado el límite de 10 comentarios por hora. Inténtalo más tarde.";

const SELF_RATING =
  "No puedes valorar tus propias recetas.";

const RATING_SERVICE =
  "src/services/recipes/recipe-rating-service.ts";

const COMMENT_SERVICE =
  "src/services/recipes/recipe-comment-service.ts";

const RATING_ACTIONS =
  "src/app/(public)/recipes/rating-actions.ts";

const COMMENT_ACTIONS =
  "src/app/(public)/recipes/comment-actions.ts";

const PANEL =
  "src/components/recipes/recipe-comments-panel.tsx";

function load(path, imports = {}) {
  const code = ts.transpileModule(
    readFileSync(path, "utf8"),
    {
      fileName: path,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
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
    code,
  )(
    require,
    testModule,
    testModule.exports,
    { ...console, error() {} },
  );

  return testModule.exports;
}

function fixtures(rpcError = null) {
  const calls = [];

  const client = {
    async rpc(name, parameters) {
      calls.push({ name, parameters });

      return {
        data:
          name === "add_recipe_comment" ||
          name === "finalize_recipe_comment_publication"
            ? COMMENT
            : null,
        error: rpcError,
      };
    },

    get storage() {
      assert.fail(
        "Community actions must not delete Storage objects directly",
      );
    },
  };

  const errors = load(
    "src/lib/errors/supabase-error.ts",
  );

  const ratingService = load(
    RATING_SERVICE,
    {
      "@/lib/supabase/server": {
        createClient: async () => client,
      },
    },
  );

  const commentService = load(
    COMMENT_SERVICE,
    {
      "@/lib/supabase/server": {
        createClient: async () => client,
      },

      "@/lib/recipes/recipe-image-delivery": {
        buildCommentImageUrl: path => path,
      },
    },
  );

  const ratings = load(
    RATING_ACTIONS,
    {
      "@/lib/errors/supabase-error": errors,

      "@/services/recipes/recipe-rating-service":
        ratingService,
    },
  );

  const comments = load(
    COMMENT_ACTIONS,
    {
      "@/lib/errors/supabase-error": errors,

      "@/services/recipes/recipe-comment-service":
        commentService,
    },
  );

  return { ratings, comments, calls };
}


test("QTA-A01 - Rating quota returns a friendly message", async () => {
  const f = fixtures({
    code: "PT429",
    details: "rating",
    message: "Internal quota error",
  });

  assert.deepEqual(
    await f.ratings.setRecipeRatingAction(RECIPE, 5),
    {
      success: false,
      message: RATING_LIMIT,
      currentUserRating: null,
    },
  );

  assert.deepEqual(f.calls, [
    {
      name: "set_recipe_rating",
      parameters: {
        p_recipe_id: RECIPE,
        p_rating: 5,
      },
    },
  ]);
});


test("QTA-A02 - Self-rating returns a specific message", async () => {
  const f = fixtures({
    code: "PT403",
    message: "Authors cannot rate their own recipes",
  });

  const result =
    await f.ratings.setRecipeRatingAction(RECIPE, 5);

  assert.equal(result.success, false);
  assert.equal(result.message, SELF_RATING);
  assert.equal(result.currentUserRating, null);
});


test("QTA-A03 - Existing rating errors remain compatible", async () => {
  const cases = [
    [
      "42501",
      "Necesitas iniciar sesión para valorar una receta.",
    ],
    [
      "P0002",
      "No se encontró la receta o tu perfil de usuario.",
    ],
    [
      "22023",
      "Solo se pueden valorar recetas publicadas.",
    ],
    [
      "XX000",
      "No se pudo guardar la valoración.",
    ],
  ];

  for (const [code, message] of cases) {
    const f = fixtures({ code });

    const result =
      await f.ratings.setRecipeRatingAction(RECIPE, 4);

    assert.equal(result.success, false);
    assert.equal(result.message, message);
  }
});


test("QTA-A04 - Rating creation and withdrawal preserve RPC contracts", async () => {
  const f = fixtures();

  assert.deepEqual(
    await f.ratings.setRecipeRatingAction(RECIPE, 4),
    {
      success: true,
      message: "Valoración guardada.",
      currentUserRating: 4,
    },
  );

  assert.deepEqual(
    await f.ratings.deleteRecipeRatingAction(RECIPE),
    {
      success: true,
      message: "Valoración eliminada.",
      currentUserRating: null,
    },
  );

  assert.deepEqual(f.calls, [
    {
      name: "set_recipe_rating",
      parameters: {
        p_recipe_id: RECIPE,
        p_rating: 4,
      },
    },
    {
      name: "delete_recipe_rating",
      parameters: {
        p_recipe_id: RECIPE,
      },
    },
  ]);
});


test("QTA-A05 - Text publication quota is classified correctly", async () => {
  const f = fixtures({
    code: "PT429",
    details: "comment_publication",
  });

  assert.deepEqual(
    await f.comments.addRecipeCommentAction(
      RECIPE,
      "Test comment",
    ),
    {
      success: false,
      message: COMMENT_LIMIT,
      reason: "publication_quota",
    },
  );
});


test("QTA-A06 - Photo finalization uses the same publication quota", async () => {
  const f = fixtures({
    code: "PT429",
    details: "comment_publication",
  });

  assert.deepEqual(
    await f.comments.finalizeRecipeCommentPublicationAction(
      COMMENT,
    ),
    {
      success: false,
      message: COMMENT_LIMIT,
      reason: "publication_quota",
    },
  );

  assert.equal(
    f.calls[0].name,
    "finalize_recipe_comment_publication",
  );
});


test("QTA-A07 - Publication reservation retains its independent limit", async () => {
  const f = fixtures({
    code: "PT429",
    message: "Too many active comment reservations",
  });

  assert.deepEqual(
    await f.comments.reserveRecipeCommentPublicationAction(
      RECIPE,
      "Test comment",
      ["image/png"],
    ),
    {
      success: false,
      message: "Tienes demasiadas publicaciones pendientes. Inténtalo más tarde.",
    },
  );
});


test("QTA-A08 - Image editing retains its reservation error", async () => {
  const f = fixtures({
    code: "PT429",
    message: "Too many active edit image reservations",
  });

  assert.deepEqual(
    await f.comments.reserveRecipeCommentReplacementImageAction(
      COMMENT,
      "image/png",
      [],
      [],
    ),
    {
      success: false,
      message: "Demasiadas subidas pendientes. Espera a que caduquen antes de volver a intentarlo.",
    },
  );
});


test("QTA-A09 - Unknown publication failures are not falsely classified", async () => {
  const f = fixtures({
    code: "XX000",
    message: "Private internal diagnostic",
  });

  const result =
    await f.comments.finalizeRecipeCommentPublicationAction(
      COMMENT,
    );

  assert.deepEqual(result, {
    success: false,
    message: "No se pudo completar la operación.",
  });

  assert.doesNotMatch(
    result.message,
    /Private internal diagnostic/,
  );
});


test("QTA-A10 - Frontend preserves explicit quota and uncertain-result branches", () => {
  const panel = readFileSync(PANEL, "utf8");

  const start = panel.indexOf(
    "await finalizeRecipeCommentPublicationAction(",
  );

  assert.ok(start >= 0);

  const branch = panel.slice(
    start,
    start + 1000,
  );

  assert.match(
    branch,
    /result\.reason === "publication_quota"\s*\?\s*result\.message/,
  );

  assert.match(
    branch,
    /No se pudo confirmar la publicación/,
  );

  assert.match(
    branch,
    /Comprueba los comentarios antes de volver a intentarlo/,
  );

  assert.match(
    branch,
    /router\.refresh\(\);\s*return;/,
  );
});
