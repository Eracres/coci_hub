import test from "node:test";
import assert from "node:assert/strict";

import {
  buildCommentImageUrl,
  isValidCommentImagePath,
  isValidRecipeImagePath,
  handleRecipeImageRequest,
} from "../src/lib/recipes/recipe-image-delivery.ts";

const uuid = "00000000-0000-4000-8000-000000000001";

const path = `${uuid}/${uuid}/${uuid}.jpg`;

const jpeg = () =>
  new Blob([new Uint8Array([255, 216, 255, 224])]);

const request = () =>
  new Request(
    `https://example.test${buildCommentImageUrl(path)}`
  );

const options = {
  validatePath: isValidCommentImagePath,
  recheckAuthorization: true,
};

test("Canonical community image paths", () => {
  for (const ext of ["jpg", "png", "webp"]) {
    assert.equal(
      isValidCommentImagePath(`${uuid}/${uuid}/${uuid}.${ext}`),
      true,
    );
  }
});

test("Malformed or foreign-format paths rejected", () => {
  for (const value of [
    null,
    "",
    `../${path}`,
    `${path}\n`,
    `${path}.svg`,
    `recipes/${uuid}/main.jpg`,
    `${uuid}/${uuid}/file.jpg`,
    `${uuid}/${uuid}/${uuid}.jpeg`,
  ]) {
    assert.equal(isValidCommentImagePath(value), false);
    assert.equal(buildCommentImageUrl(value), null);
  }

  assert.equal(isValidRecipeImagePath(path), false);
});

test("Internal comment URL", () => {
  const url = new URL(
    buildCommentImageUrl(path),
    "https://example.test",
  );

  assert.equal(url.pathname, "/api/comment-images");
  assert.equal(url.searchParams.get("path"), path);
});

test("Unauthorized image is never downloaded", async () => {
  let downloads = 0;

  const response = await handleRecipeImageRequest(
    request(),
    {
      authorize: async () => false,
      download: async () => {
        downloads++;
        return jpeg();
      },
    },
    options,
  );

  assert.equal(response.status, 404);
  assert.equal(downloads, 0);
});

test("Authorized comment image has no shared cache", async () => {
  let checks = 0;

  const response = await handleRecipeImageRequest(
    request(),
    {
      authorize: async () => {
        checks++;
        return true;
      },
      download: async () => jpeg(),
    },
    options,
  );

  assert.equal(response.status, 200);
  assert.equal(checks, 2);
  assert.equal(response.headers.get("content-type"), "image/jpeg");
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.equal(response.headers.get("cdn-cache-control"), "no-store");
});

test("Moderation during download blocks the response", async () => {
  let checks = 0;

  const response = await handleRecipeImageRequest(
    request(),
    {
      authorize: async () => ++checks === 1,
      download: async () => jpeg(),
    },
    options,
  );

  assert.equal(response.status, 404);
});

test("Invalid image signature is rejected", async () => {
  const response = await handleRecipeImageRequest(
    request(),
    {
      authorize: async () => true,
      download: async () => new Blob(["not an image"]),
    },
    options,
  );

  assert.equal(response.status, 502);
});

test("Reader failure returns a sanitized response", async () => {
  const response = await handleRecipeImageRequest(
    request(),
    {
      authorize: async () => true,
      download: async () => {
        throw new Error("Private diagnostic");
      },
    },
    options,
  );

  assert.equal(response.status, 503);
  assert.equal(await response.text(), "");
});
