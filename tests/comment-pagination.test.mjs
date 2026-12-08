import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const SERVICE =
  "src/services/recipes/recipe-comment-service.ts";

const ACTION =
  "src/app/(public)/recipes/comment-pagination-actions.ts";

const PANEL =
  "src/components/recipes/recipe-comments-panel.tsx";

const SECTION =
  "src/components/recipes/recipe-comments-section.tsx";

const RECIPE = "79069dfa-9522-4f4c-ac59-f238766426e2";
const AUTHOR = "43223038-4729-41e0-abf0-519b98c18bea";
const STAMP = "2026-12-05T10:00:00.123456+00:00";

function row(n) {
  return {
    comment_id:
      "00000000-0000-4000-8000-" +
      String(n).padStart(12, "0"),
    author_id: AUTHOR,
    author_display_name: "Test author",
    author_avatar_url: null,
    body: "Test comment",
    image_paths: [],
    created_at: STAMP,
    updated_at: STAMP,
    is_own: false,
  };
}

function load(path, imports) {
  const js = ts.transpileModule(
    readFileSync(path, "utf8"),
    {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
      },
    },
  ).outputText;

  const testModule = { exports: {} };

  new Function(
    "require",
    "module",
    "exports",
    "console",
    js,
  )(
    name => {
      assert.ok(Object.hasOwn(imports, name), name);
      return imports[name];
    },
    testModule,
    testModule.exports,
    { ...console, error() {} },
  );

  return testModule.exports;
}

function fixtures(data, authenticated = false, error = null) {
  const calls = [];

  const client = {
    auth: {
      getClaims: async () => ({
        data: {
          claims: authenticated ? { sub: AUTHOR } : {},
        },
      }),
    },
    rpc: async (name, args) => {
      calls.push({ name, args });
      return { data, error };
    },
  };

  const service = load(SERVICE, {
    "@/lib/supabase/server": {
      createClient: async () => client,
    },
    "@/lib/recipes/recipe-image-delivery": {
      buildCommentImageUrl: path =>
        path === "invalid" ? null : "/api/comment-images?test",
    },
  });

  const action = load(ACTION, {
    "@/services/recipes/recipe-comment-service": service,
  });

  return { ...service, ...action, calls };
}

function empty(totalCount = 0) {
  return {
    comments: [],
    totalCount,
    hasMore: false,
    nextCursor: null,
  };
}

function fullPage() {
  const comments = Array.from(
    { length: 10 },
    (_, i) => row(10 - i),
  );

  return {
    comments,
    totalCount: 25,
    hasMore: true,
    nextCursor: {
      id: comments[9].comment_id,
      createdAt: STAMP,
    },
  };
}

test("PAG-A01 - Initial page uses bounded RPC", async () => {
  const f = fixtures(fullPage());
  const result = await f.getRecipeComments(RECIPE);

  assert.equal(result.comments.length, 10);
  assert.equal(result.totalCount, 25);
  assert.equal(result.hasMore, true);

  assert.deepEqual(f.calls, [{
    name: "get_recipe_comments_page",
    args: {
      p_recipe_id: RECIPE,
      p_before_created_at: null,
      p_before_id: null,
    },
  }]);
});

test("PAG-A02 - Cursor retains exact timestamp precision", async () => {
  const cursor = {
    id: row(11).comment_id,
    createdAt: STAMP,
  };

  const f = fixtures(fullPage());

  await f.getRecipeComments(RECIPE, cursor);

  assert.equal(
    f.calls[0].args.p_before_created_at,
    STAMP,
  );

  assert.equal(
    f.calls[0].args.p_before_id,
    cursor.id,
  );
});

test("PAG-A03 - Ownership and image mapping preserved", async () => {
  const payload = {
    ...empty(1),
    comments: [{
      ...row(1),
      is_own: true,
      image_paths: ["valid", "invalid"],
    }],
  };

  const auth = await fixtures(
    payload, true,
  ).getRecipeComments(RECIPE);

  const anon = await fixtures(
    payload,
  ).getRecipeComments(RECIPE);

  assert.equal(auth.comments[0].isOwn, true);
  assert.equal(anon.comments[0].isOwn, false);
  assert.equal(auth.comments[0].images.length, 1);
  assert.equal(auth.comments[0].images[0].path, "valid");
});

test("PAG-A04 - Empty page preserves global visible count", async () => {
  const result = await fixtures(
    empty(25),
  ).getRecipeComments(RECIPE);

  assert.deepEqual(result.comments, []);
  assert.equal(result.totalCount, 25);
  assert.equal(result.hasMore, false);
  assert.equal(result.nextCursor, null);
});

test("PAG-A05 - Invalid input rejected before RPC", async () => {
  const f = fixtures(empty());

  for (const cursor of [
    {},
    { id: row(1).comment_id },
    { createdAt: STAMP },
    { id: row(1).comment_id, createdAt: "infinity" },
    { id: "invalid", createdAt: STAMP },
  ]) {
    await assert.rejects(
      f.getRecipeComments(RECIPE, cursor),
    );
  }

  await assert.rejects(
    f.getRecipeComments("invalid"),
  );

  assert.equal(f.calls.length, 0);
});

test("PAG-A06 - Invalid page contracts rejected", async () => {
  const full = fullPage();

  for (const data of [
    null,
    [],
    { ...full, comments: [...full.comments, row(11)] },
    { ...full, totalCount: 1 },
    { ...full, hasMore: "true" },
    { ...full, nextCursor: null },
    {
      ...full,
      nextCursor: {
        ...full.nextCursor,
        id: row(20).comment_id,
      },
    },
    {
      ...full,
      comments: [
        ...full.comments.slice(0, 9),
        full.comments[0],
      ],
    },
  ]) {
    await assert.rejects(
      fixtures(data).getRecipeComments(RECIPE),
    );
  }
});

test("PAG-A07 - Server action sanitizes failures", async () => {
  const f = fixtures(null, false, {
    message: "Private database diagnostic",
  });

  const result =
    await f.getRecipeCommentsPageAction(RECIPE);

  assert.equal(result.success, false);
  assert.doesNotMatch(result.message, /Private database/);
});

test("PAG-A08 - Server action returns one valid page", async () => {
  const f = fixtures(fullPage());

  const result =
    await f.getRecipeCommentsPageAction(RECIPE);

  assert.equal(result.success, true);
  assert.equal(result.page.comments.length, 10);
  assert.equal(result.page.totalCount, 25);
  assert.equal(f.calls.length, 1);
});

test("PAG-A09 - Navigation and refresh state are bounded", () => {
  const panel = readFileSync(PANEL, "utf8");

  assert.match(panel, /navigation\?\.base === initialPage/);
  assert.match(panel, /cursors\.slice\(0, -1\)/);
  assert.match(panel, /page: result\.page/);
  assert.match(panel, /targetCursors\.length > 1/);

  assert.equal(
    [...panel.matchAll(
      /setNavigation\(null\);\s*router\.refresh\(\);/g,
    )].length,
    8,
  );

  assert.doesNotMatch(
    panel,
    /setComments\(|comments\.concat\(/,
  );
});

test("PAG-A10 - Total count and lazy images preserve UI", () => {
  const panel = readFileSync(PANEL, "utf8");
  const section = readFileSync(SECTION, "utf8");

  assert.match(section, /await getRecipeComments\(recipeId\)/);
  assert.match(section, /initialPage=\{initialPage\}/);
  assert.match(panel, /\$\{totalCount\} comentarios/);
  assert.match(panel, /loading="lazy"/);
  assert.match(panel, /handlePage\("previous"\)/);
  assert.match(panel, /handlePage\("next"\)/);
  assert.match(panel, /editingCommentId !== null/);
  assert.match(panel, /result\.reason === "publication_quota"/);
});
