import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const ACTION = "src/app/(public)/recipes/comment-actions.ts";
const HELPER = "src/lib/errors/supabase-error.ts";

function load(path, imports = {}) {
  const result = ts.transpileModule(readFileSync(path, "utf8"), {
    fileName: path,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const mod = { exports: {} };
  new Function("require", "module", "exports", "console", result.outputText)(
    name => {
      assert.ok(Object.hasOwn(imports, name), "Unexpected dependency: " + name);
      return imports[name];
    },
    mod, mod.exports, { error() {} },
  );
  return mod.exports;
}

const errors = load(HELPER);

function action(run) {
  const calls = [];
  const service = {
    async addRecipeComment(...args) {
      calls.push(args);
      return run();
    },
  };
  const mod = load(ACTION, {
    "@/lib/errors/supabase-error": errors,
    "@/services/recipes/recipe-comment-service": service,
  });
  return { invoke: mod.addRecipeCommentAction, calls };
}

const missing = "No se encontró la receta, el comentario o tu perfil.";
const generic = "No se pudo completar la operación.";
const cases = [
  ["PT404", missing],
  ["P0002", missing],
  ["42501", "No tienes permisos para realizar esta acción."],
  ["22023", "Los datos enviados no son válidos."],
  ["PT409", "El comentario ha cambiado. Vuelve a abrirlo antes de editar."],
  ["PT429", "Has alcanzado el límite de 10 comentarios por hora. Inténtalo más tarde.", "publication_quota"],
  ["PZC05", "La reserva de la foto ha caducado o no es válida. Vuelve a seleccionar la imagen."],
  ["UNKNOWN", generic],
  [null, generic],
];

for (const [code, message, reason] of cases) {
  test("RED31 publication action: " + String(code), async () => {
    const { invoke, calls } = action(() => { throw code === null ? null : { code, message: "private-backend-value" }; });
    const result = await invoke("synthetic-id", "  Texto sintético  ");
    assert.deepEqual(result, { success: false, message, ...(reason ? { reason } : {}) });
    assert.deepEqual(calls, [["synthetic-id", "Texto sintético"]]);
  });
}

test("RED31 publication action: mocked success unchanged", async () => {
  const { invoke, calls } = action(() => "synthetic-comment-id");
  assert.deepEqual(await invoke("synthetic-id", "Texto"), {
    success: true, message: "Comentario publicado.", commentId: "synthetic-comment-id",
  });
  assert.deepEqual(calls, [["synthetic-id", "Texto"]]);
});

test("RED31 publication action: blank body rejected without service call", async () => {
  const { invoke, calls } = action(() => { throw new Error("Unexpected service call"); });
  assert.deepEqual(await invoke("synthetic-id", "  "), {
    success: false, message: "Escribe un comentario antes de publicarlo.",
  });
  assert.deepEqual(calls, []);
});
