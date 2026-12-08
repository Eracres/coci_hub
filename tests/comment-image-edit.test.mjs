import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const SERVICE =
  "src/services/recipes/recipe-comment-service.ts";

const ACTIONS =
  "src/app/(public)/recipes/comment-actions.ts";

const PANEL =
  "src/components/recipes/recipe-comments-panel.tsx";

const COMMENT_ID =
  "00000000-0000-4000-8000-000000000001";

const AUTHOR_ID =
  "00000000-0000-4000-8000-000000000002";

const PREFIX =
  `${AUTHOR_ID}/${COMMENT_ID}/`;

const A =
  `${PREFIX}00000000-0000-4000-8000-00000000000a.jpg`;

const B =
  `${PREFIX}00000000-0000-4000-8000-00000000000b.jpg`;

const C =
  `${PREFIX}00000000-0000-4000-8000-00000000000c.jpg`;

const D =
  `${PREFIX}00000000-0000-4000-8000-00000000000d.jpg`;

const BODY = "Original comment";
const UPDATED_BODY = "Updated comment";

function source(path) {
  return readFileSync(path, "utf8");
}

function load(path, imports) {
  const compiled = ts.transpileModule(source(path), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
    },
  }).outputText;

  const testModule = { exports: {} };

  const require = name => {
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

  const client = {
    async rpc(name, parameters) {
      calls.push({ name, parameters });

      return {
        data:
          name === "reserve_recipe_comment_replacement_image"
            ? D
            : null,
        error: rpcError,
      };
    },

    get storage() {
      assert.fail(
        "Server-side comment editing must not access Storage directly",
      );
    },
  };

  const service = load(SERVICE, {
    "@/lib/supabase/server": {
      createClient: async () => client,
    },

    "@/lib/recipes/recipe-image-delivery": {
      buildCommentImageUrl: path => path,
    },
  });

  const actions = load(ACTIONS, {
    "@/lib/errors/supabase-error": {
      errorHasCode: (error, code) =>
        error?.code === code,
    },

    "@/services/recipes/recipe-comment-service":
      service,
  });

  return {
    service,
    actions,
    calls,
  };
}

function editCall(
  expectedPaths,
  removedPaths,
  addedPaths,
  body = BODY,
) {
  return {
    name: "edit_recipe_comment_images",
    parameters: {
      p_comment_id: COMMENT_ID,
      p_body: body,
      p_expected_body: BODY,
      p_expected_paths: expectedPaths,
      p_removed_paths: removedPaths,
      p_added_paths: addedPaths,
    },
  };
}

/* =========================================================
   EDIT-A01: INDIVIDUAL REMOVAL
========================================================= */

test("EDIT-A01 - Individual removal uses atomic RPC", async () => {
  const f = fixtures();

  const result =
    await f.actions.editRecipeCommentImagesAction(
      COMMENT_ID,
      BODY,
      BODY,
      [A, B, C],
      [A],
      [],
    );

  assert.equal(result.success, true);

  assert.deepEqual(f.calls, [
    editCall([A, B, C], [A], []),
  ]);
});

/* =========================================================
   EDIT-A02: REMOVE ALL PHOTOGRAPHS
========================================================= */

test("EDIT-A02 - Remove all images without deleting comment", async () => {
  const f = fixtures();

  const result =
    await f.actions.editRecipeCommentImagesAction(
      COMMENT_ID,
      BODY,
      BODY,
      [A, B, C],
      [A, B, C],
      [],
    );

  assert.equal(result.success, true);

  assert.deepEqual(f.calls, [
    editCall(
      [A, B, C],
      [A, B, C],
      [],
    ),
  ]);
});

/* =========================================================
   EDIT-A03: FULL CAPACITY REPLACEMENT
========================================================= */

test("EDIT-A03 - Replace an image at full capacity", async () => {
  const f = fixtures();

  const reservation =
    await f.actions.reserveRecipeCommentReplacementImageAction(
      COMMENT_ID,
      "image/jpeg",
      [A, B, C],
      [A],
    );

  assert.equal(reservation.success, true);
  assert.equal(reservation.path, D);

  const result =
    await f.actions.editRecipeCommentImagesAction(
      COMMENT_ID,
      UPDATED_BODY,
      BODY,
      [A, B, C],
      [A],
      [reservation.path],
    );

  assert.equal(result.success, true);

  assert.deepEqual(f.calls, [
    {
      name: "reserve_recipe_comment_replacement_image",
      parameters: {
        p_comment_id: COMMENT_ID,
        p_extension: "jpg",
        p_expected_paths: [A, B, C],
        p_removed_paths: [A],
      },
    },

    editCall(
      [A, B, C],
      [A],
      [D],
      UPDATED_BODY,
    ),
  ]);
});

/* =========================================================
   EDIT-A04: MAXIMUM CAPACITY
========================================================= */

test("EDIT-A04 - Reject fourth image without removal", async () => {
  const f = fixtures();

  const reservation =
    await f.actions.reserveRecipeCommentReplacementImageAction(
      COMMENT_ID,
      "image/jpeg",
      [A, B, C],
      [],
    );

  assert.equal(reservation.success, false);

  const result =
    await f.actions.editRecipeCommentImagesAction(
      COMMENT_ID,
      BODY,
      BODY,
      [A, B, C],
      [],
      [D],
    );

  assert.equal(result.success, false);
  assert.deepEqual(f.calls, []);
});

/* =========================================================
   EDIT-A05: INVALID PATHS
========================================================= */

test("EDIT-A05 - Reject invalid or duplicate selections", async () => {
  const f = fixtures();

  const invalidCases = [
    {
      expected: [A, B],
      removed: [C],
      added: [],
    },
    {
      expected: [A, B],
      removed: [A, A],
      added: [],
    },
    {
      expected: [A, A],
      removed: [],
      added: [],
    },
    {
      expected: [A, B],
      removed: [A],
      added: [D, D],
    },
    {
      expected: [A, B],
      removed: [A],
      added: [A],
    },
    {
      expected: [A, B],
      removed: [],
      added: [""],
    },
    {
      expected: [A, B],
      removed: [],
      added: [null],
    },
    {
      expected: null,
      removed: [],
      added: [],
    },
  ];

  for (const selection of invalidCases) {
    const result =
      await f.actions.editRecipeCommentImagesAction(
        COMMENT_ID,
        BODY,
        BODY,
        selection.expected,
        selection.removed,
        selection.added,
      );

    assert.equal(
      result.success,
      false,
      JSON.stringify(selection),
    );
  }

  assert.deepEqual(f.calls, []);
});

/* =========================================================
   EDIT-A06: STALE SNAPSHOT
========================================================= */

test("EDIT-A06 - Stale snapshot produces explicit conflict", async () => {
  const f = fixtures({ code: "PT409" });

  const result =
    await f.actions.editRecipeCommentImagesAction(
      COMMENT_ID,
      UPDATED_BODY,
      BODY,
      [A, B],
      [A],
      [],
    );

  assert.equal(result.success, false);

  assert.equal(
    result.message,
    "El comentario ha cambiado. Vuelve a abrirlo antes de editar.",
  );

  const reservation =
    await f.actions.reserveRecipeCommentReplacementImageAction(
      COMMENT_ID,
      "image/jpeg",
      [A, B],
      [A],
    );

  assert.equal(reservation.success, false);
  assert.equal(reservation.message, result.message);

  assert.equal(f.calls.length, 2);
});

/* =========================================================
   EDIT-A07: DATABASE ERRORS
========================================================= */

test("EDIT-A07 - Preserve RPC errors and reject unauthorized edits", async () => {
  const error = { code: "42501" };
  const f = fixtures(error);

  await assert.rejects(
    () =>
      f.service.editRecipeCommentImages(
        COMMENT_ID,
        BODY,
        BODY,
        [A, B],
        [A],
        [],
      ),
    received => received === error,
  );

  const result =
    await f.actions.editRecipeCommentImagesAction(
      COMMENT_ID,
      BODY,
      BODY,
      [A, B],
      [A],
      [],
    );

  assert.equal(result.success, false);

  assert.equal(
    result.message,
    "No tienes permisos para realizar esta acción.",
  );

  const expired = fixtures({
    code: "PZC05",
  });

  const expiredResult =
    await expired.actions.editRecipeCommentImagesAction(
      COMMENT_ID,
      BODY,
      BODY,
      [A, B],
      [A],
      [D],
    );

  assert.equal(expiredResult.success, false);

  assert.equal(
    expiredResult.message,
    "La reserva de la foto ha caducado o no es válida. Vuelve a seleccionar la imagen.",
  );
});

/* =========================================================
   EDIT-A08: COMMENT BODY
========================================================= */

test("EDIT-A08 - Reject invalid comment text before RPC", async () => {
  const f = fixtures();

  for (const body of [
    "",
    "   ",
    "a".repeat(2001),
    null,
  ]) {
    const result =
      await f.actions.editRecipeCommentImagesAction(
        COMMENT_ID,
        body,
        BODY,
        [A, B],
        [A],
        [],
      );

    assert.equal(result.success, false);
  }

  assert.deepEqual(f.calls, []);
});

/* =========================================================
   EDIT-A09: NO DIRECT STORAGE REMOVAL
========================================================= */

test("EDIT-A09 - Editor preserves controlled cleanup architecture", () => {
  for (const path of [
    SERVICE,
    ACTIONS,
    PANEL,
  ]) {
    assert.doesNotMatch(
      source(path),
      /\.remove\s*\(/,
    );
  }

  const panel = source(PANEL);

  assert.match(
    panel,
    /await editRecipeCommentImagesAction\s*\(/,
  );

  assert.match(
    panel,
    /await reserveRecipeCommentReplacementImageAction\s*\(/,
  );

  assert.match(
    panel,
    /upsert:\s*false/,
  );

  assert.match(
    panel,
    /Quitar foto existente/,
  );

  assert.match(
    panel,
    /Restaurar foto/,
  );

  assert.match(
    panel,
    /setEditingRemovedPaths\(\[\]\)/,
  );
});
