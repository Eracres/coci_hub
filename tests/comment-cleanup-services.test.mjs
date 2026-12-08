import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const AUTHOR_SERVICE =
  "src/services/recipes/recipe-comment-service.ts";

const ADMIN_SERVICE =
  "src/services/recipes/admin-recipe-comment-service.ts";

const AUTHOR_ACTIONS =
  "src/app/(public)/recipes/comment-actions.ts";

const ADMIN_ACTIONS =
  "src/app/admin/comments/actions.ts";

const AUTHOR_PANEL =
  "src/components/recipes/recipe-comments-panel.tsx";

const ADMIN_PANEL =
  "src/components/admin/comments/admin-recipe-comments-panel.tsx";

const COMMENT_ID = "00000000-0000-4000-8000-000000000001";

const RECIPE_SLUG = "test-recipe";

const IMAGE_PATH = "private-test-image.png";

function source(path) {
  return readFileSync(path, "utf8");
}

// Load the actual TypeScript modules with controlled
// dependencies rather than reproducing service logic.

function load(path, imports) {
  const compiled = ts.transpileModule(source(path), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
    },
  }).outputText;

  const testModule = { exports: {} };

  const require = (name) => {
    if (!Object.hasOwn(imports, name)) {
      throw new Error("Unexpected module: " + name);
    }

    return imports[name];
  };

  const logger = {
    ...console,
    error() {},
  };

  new Function(
    "require",
    "module",
    "exports",
    "console",
    compiled,
  )(require, testModule, testModule.exports, logger);

  return testModule.exports;
}

function fixtures(rpcError = null) {
  const calls = [];
  const revalidated = [];

  const client = {
    async rpc(name, parameters) {
      calls.push({ name, parameters });

      return {
        data: [IMAGE_PATH],
        error: rpcError,
      };
    },

    get storage() {
      assert.fail(
        "Deletion must not access Storage",
      );
    },
  };

  const common = {
    "@/lib/supabase/server": {
      createClient: async () => client,
    },

    "@/lib/recipes/recipe-image-delivery": {
      buildCommentImageUrl: path => path,
    },
  };

  const author = load(AUTHOR_SERVICE, common);
  const admin = load(ADMIN_SERVICE, common);

  const errorHelpers = {
    errorHasCode: (error, code) =>
      error?.code === code,
  };

  const authorActions = load(AUTHOR_ACTIONS, {
    "@/lib/errors/supabase-error": errorHelpers,
    "@/services/recipes/recipe-comment-service": author,
  });

  const adminActions = load(ADMIN_ACTIONS, {
    "@/lib/errors/supabase-error": errorHelpers,
    "@/services/recipes/admin-recipe-comment-service": admin,
    "next/cache": {
      revalidatePath(path) {
        revalidated.push(path);
      },
    },
  });

  return {
    author,
    admin,
    authorActions,
    adminActions,
    calls,
    revalidated,
  };
}

function expectedCall(name) {
  return [{
    name,
    parameters: {
      p_comment_id: COMMENT_ID,
    },
  }];
}

test("CLN-G01 - Author deletion uses only SQL RPC", async () => {
  const f = fixtures();

  await f.author.deleteRecipeComment(COMMENT_ID);

  assert.deepEqual(
    f.calls,
    expectedCall("delete_recipe_comment"),
  );
});

test("CLN-G02 - Author RPC error is preserved", async () => {
  const error = { code: "42501" };
  const f = fixtures(error);

  await assert.rejects(
    () => f.author.deleteRecipeComment(COMMENT_ID),
    received => received === error,
  );

  assert.deepEqual(
    f.calls,
    expectedCall("delete_recipe_comment"),
  );
});

test("CLN-G03 - Administrator deletion uses only SQL RPC", async () => {
  const f = fixtures();

  await f.admin.deleteAdminRecipeComment(COMMENT_ID);

  assert.deepEqual(
    f.calls,
    expectedCall("admin_delete_recipe_comment_with_images"),
  );
});

test("CLN-G04 - Administrator RPC error is preserved", async () => {
  const error = { code: "42501" };
  const f = fixtures(error);

  await assert.rejects(
    () => f.admin.deleteAdminRecipeComment(COMMENT_ID),
    received => received === error,
  );

  assert.deepEqual(
    f.calls,
    expectedCall("admin_delete_recipe_comment_with_images"),
  );
});

test("CLN-G05 - Author action reports successful deletion", async () => {
  const f = fixtures();

  assert.deepEqual(
    await f.authorActions.deleteRecipeCommentAction(COMMENT_ID),
    {
      success: true,
      message: "Comentario eliminado.",
    },
  );

  assert.deepEqual(
    f.calls,
    expectedCall("delete_recipe_comment"),
  );
});

test("CLN-G06 - Author action reports authorization rejection", async () => {
  const f = fixtures({ code: "42501" });

  const result =
    await f.authorActions.deleteRecipeCommentAction(COMMENT_ID);

  assert.equal(result.success, false);

  assert.equal(
    result.message,
    "No tienes permisos para realizar esta acción.",
  );

  assert.deepEqual(
    f.calls,
    expectedCall("delete_recipe_comment"),
  );
});

test("CLN-G07 - Administrator action preserves revalidation", async () => {
  const f = fixtures();

  const result =
    await f.adminActions.deleteAdminRecipeCommentAction(
      COMMENT_ID,
      RECIPE_SLUG,
    );

  assert.deepEqual(result, {
    success: true,
    warning: false,
    message: "Comentario eliminado definitivamente.",
  });

  assert.deepEqual(
    f.revalidated,
    ["/admin/comments", `/recipes/${RECIPE_SLUG}`],
  );

  assert.deepEqual(
    f.calls,
    expectedCall("admin_delete_recipe_comment_with_images"),
  );
});

test("CLN-G08 - Administrator rejection does not revalidate", async () => {
  const f = fixtures({ code: "42501" });

  const result =
    await f.adminActions.deleteAdminRecipeCommentAction(
      COMMENT_ID,
      RECIPE_SLUG,
    );

  assert.equal(result.success, false);

  assert.equal(
    result.message,
    "No tienes permisos para moderar comentarios.",
  );

  assert.deepEqual(f.revalidated, []);

  assert.deepEqual(
    f.calls,
    expectedCall("admin_delete_recipe_comment_with_images"),
  );
});

test("CLN-G09 - Direct removal interfaces are absent", () => {
  const f = fixtures();

  assert.equal(f.author.removeRecipeCommentImages, undefined);

  assert.equal(
    f.authorActions.removeRecipeCommentImagesAction,
    undefined,
  );

  for (const path of [
    AUTHOR_SERVICE,
    ADMIN_SERVICE,
    AUTHOR_PANEL,
  ]) {
    assert.doesNotMatch(
      source(path),
      /\.remove\s*\(/,
    );
  }

  assert.doesNotMatch(
    source(AUTHOR_PANEL),
    /removeUploadedImages|removeRecipeCommentImagesAction/,
  );

  const deletionHandler =
    source(AUTHOR_PANEL).split("  function handleDelete(")[1];

  assert.ok(deletionHandler);

  assert.match(
    deletionHandler,
    /await deleteRecipeCommentAction\s*\(/,
  );

  assert.match(
    source(ADMIN_PANEL),
    /fotografías quedarán pendientes de limpieza/,
  );
});

test("CLN-G10 - Hide and restore behavior remains unchanged", async () => {
  const f = fixtures();

  for (const hidden of [true, false]) {
    const result =
      await f.adminActions.setAdminRecipeCommentHiddenAction(
        COMMENT_ID,
        hidden,
        RECIPE_SLUG,
      );

    assert.equal(result.success, true);

    assert.equal(
      result.message,
      hidden
        ? "Comentario ocultado."
        : "Comentario restaurado.",
    );
  }

  assert.deepEqual(f.calls, [
    {
      name: "admin_set_recipe_comment_hidden",
      parameters: {
        p_comment_id: COMMENT_ID,
        p_hidden: true,
      },
    },
    {
      name: "admin_set_recipe_comment_hidden",
      parameters: {
        p_comment_id: COMMENT_ID,
        p_hidden: false,
      },
    },
  ]);

  assert.deepEqual(f.revalidated, [
    "/admin/comments",
    `/recipes/${RECIPE_SLUG}`,
    "/admin/comments",
    `/recipes/${RECIPE_SLUG}`,
  ]);
});
