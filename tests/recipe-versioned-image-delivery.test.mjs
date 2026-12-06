import test from "node:test";
import assert from "node:assert/strict";

import {
  isValidRecipeImagePath,
  isValidCommentImagePath,
  buildRecipeImageUrl,
  handleRecipeImageRequest,
} from "../src/lib/recipes/recipe-image-delivery.ts";

const recipeId =
  "79069dfa-9522-4f4c-ac59-f238766426e2";

const imageId =
  "85bd5402-4eca-49ab-9746-f2b3cb03e63c";

const path =
  `recipes/${recipeId}/main-${imageId}.jpg`;

const origin = "https://cocihub.example.test";

const jpeg = () =>
  new Blob([
    new Uint8Array([255, 216, 255, 217]),
  ]);

const request = () =>
  new Request(
    `${origin}${buildRecipeImageUrl(path)}`
  );

test("DLV-A01 - Legacy and versioned path compatibility", () => {
  for (const ext of ["jpg", "jpeg", "png", "webp"]) {
    assert.equal(
      isValidRecipeImagePath(
        `recipes/${recipeId}/main.${ext}`
      ),
      true
    );

    assert.equal(
      isValidRecipeImagePath(
        `recipes/${recipeId}/main-${imageId}.${ext}`
      ),
      true
    );
  }
});

test("DLV-A02 - Malformed and cross-bucket paths rejected", () => {
  for (const invalid of [
    `recipes/${recipeId}/main-invalid.jpg`,
    `recipes/${recipeId}/main-${imageId}.svg`,
    `recipes/${recipeId}/main-${imageId.toUpperCase()}.jpg`,
    `recipes/${recipeId}/nested/main-${imageId}.jpg`,
    `${path}/extra`,
    `${path}?other=1`,
    `${path}\n`,
    ` ${path}`,
    `${recipeId}/${recipeId}/${imageId}.jpg`,
  ]) {
    assert.equal(
      isValidRecipeImagePath(invalid),
      false
    );

    assert.equal(
      buildRecipeImageUrl(invalid),
      null
    );
  }

  assert.equal(isValidCommentImagePath(path), false);
});

test("DLV-A03 - Versioned internal image URL", () => {
  const url = new URL(
    buildRecipeImageUrl(path, 12),
    origin
  );

  assert.equal(url.pathname, "/api/recipe-images");
  assert.equal(url.searchParams.get("path"), path);
  assert.equal(url.searchParams.get("v"), "12");
});

test("DLV-A04 - Authorized versioned image delivery", async () => {
  const calls = [];

  const response = await handleRecipeImageRequest(
    request(),
    {
      authorize: async (value) => {
        calls.push(["authorize", value]);
        return true;
      },

      download: async (value) => {
        calls.push(["download", value]);
        return jpeg();
      },
    },
    { recheckAuthorization: true }
  );

  assert.equal(response.status, 200);

  assert.deepEqual(calls, [
    ["authorize", path],
    ["download", path],
    ["authorize", path],
  ]);

  assert.equal(
    response.headers.get("content-type"),
    "image/jpeg"
  );

  assert.match(
    response.headers.get("cache-control"),
    /no-store/
  );

  assert.deepEqual(
    new Uint8Array(await response.arrayBuffer()),
    new Uint8Array(await jpeg().arrayBuffer())
  );
});

test("DLV-A05 - Authorization loss prevents delivery", async () => {
  let checks = 0;
  let downloads = 0;

  const response = await handleRecipeImageRequest(
    request(),
    {
      authorize: async () => ++checks === 1,

      download: async () => {
        downloads++;
        return jpeg();
      },
    },
    { recheckAuthorization: true }
  );

  assert.equal(response.status, 404);
  assert.equal(checks, 2);
  assert.equal(downloads, 1);
  assert.equal(await response.text(), "");
});
