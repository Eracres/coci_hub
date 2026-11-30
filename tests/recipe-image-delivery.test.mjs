import test from "node:test";

import assert from "node:assert/strict";

import {

  isValidRecipeImagePath,

  buildRecipeImageUrl,

  handleRecipeImageRequest,

} from "../src/lib/recipes/recipe-image-delivery.ts";


/* =========================================================
   FIXTURES
========================================================= */

const RECIPE_ID =
  "79069dfa-9522-4f4c-ac59-f238766426e2";

const PATH =
  `recipes/${RECIPE_ID}/main.jpg`;

const ORIGIN =
  "https://cocihub.example.test";


const IMAGE = new Blob(

  [
    new Uint8Array([
      0xff, 0xd8, 0xff, 0xd9,
    ]),
  ],

  {
    type: "image/jpeg",
  },

);


function createMocks() {

  const calls = [];


  const dependencies = {

    async authorize(path) {

      calls.push(["authorize", path]);

      return true;

    },


    async download(path) {

      calls.push(["download", path]);

      return IMAGE;

    },

  };


  return {
    calls,
    dependencies,
  };

}


function createRequest(
  path = PATH,
  method = "GET",
) {

  const params = new URLSearchParams({
    path,
  });


  return new Request(

    `${ORIGIN}/api/recipe-images?${params}`,

    { method },

  );

}


/* =========================================================
   01 - VALID CANONICAL PATHS
========================================================= */

test("01 - Canonical image paths accepted", () => {

  for (const extension of [

    "jpg",
    "jpeg",
    "png",
    "webp",

  ]) {

    assert.equal(

      isValidRecipeImagePath(
        `recipes/${RECIPE_ID}/main.${extension}`,
      ),

      true,

    );

  }

});


/* =========================================================
   02 - INVALID PATHS
========================================================= */

test("02 - Invalid image paths rejected", () => {

  for (const path of [

    null,

    undefined,

    "",

    "../main.jpg",

    "recipes/not-a-uuid/main.jpg",

    `recipes/${RECIPE_ID}/main.svg`,

    `recipes/${RECIPE_ID}/other.jpg`,

    `recipes/${RECIPE_ID}/../main.jpg`,

    ` ${PATH}`,

    `${PATH}\n`,

    "https://example.test/image.jpg",

  ]) {

    assert.equal(

      isValidRecipeImagePath(path),

      false,

    );

  }

});


/* =========================================================
   03 - INTERNAL URL GENERATION
========================================================= */

test("03 - Internal image URL generated", () => {

  const result =
    buildRecipeImageUrl(PATH);

  const url = new URL(result, ORIGIN);

  assert.equal(
    url.pathname,
    "/api/recipe-images",
  );

  assert.equal(
    url.searchParams.get("path"),
    PATH,
  );

});


/* =========================================================
   04 - IMAGE VERSION
========================================================= */

test("04 - Image version included safely", () => {

  const result =
    buildRecipeImageUrl(PATH, 123456789);

  const url = new URL(result, ORIGIN);

  assert.equal(
    url.searchParams.get("v"),
    "123456789",
  );

  assert.equal(
    buildRecipeImageUrl(null),
    null,
  );

});


/* =========================================================
   05 - METHOD RESTRICTION
========================================================= */

test("05 - Unsupported method rejected", async () => {

  const {
    dependencies,
    calls,
  } = createMocks();

  const response =
    await handleRecipeImageRequest(

      createRequest(PATH, "POST"),

      dependencies,

    );

  assert.equal(response.status, 405);

  assert.equal(calls.length, 0);

});


/* =========================================================
   06 - MISSING OR INVALID PATH
========================================================= */

test("06 - Invalid path prevents database access", async () => {

  const {
    dependencies,
    calls,
  } = createMocks();


  const requests = [

    new Request(
      `${ORIGIN}/api/recipe-images`,
    ),

    createRequest("../main.jpg"),

  ];


  for (const request of requests) {

    const response =
      await handleRecipeImageRequest(

        request,

        dependencies,

      );

    assert.equal(response.status, 400);

  }

  assert.equal(calls.length, 0);

});


/* =========================================================
   07 - DUPLICATE PARAMETERS
========================================================= */

test("07 - Duplicate image paths rejected", async () => {

  const {
    dependencies,
    calls,
  } = createMocks();


  const url = new URL(
    "/api/recipe-images",
    ORIGIN,
  );

  url.searchParams.append("path", PATH);

  url.searchParams.append("path", PATH);


  const response =
    await handleRecipeImageRequest(

      new Request(url),

      dependencies,

    );

  assert.equal(response.status, 400);

  assert.equal(calls.length, 0);

});


/* =========================================================
   08 - UNAUTHORIZED IMAGE
========================================================= */

test("08 - Unauthorized image never downloaded", async () => {

  const {
    dependencies,
    calls,
  } = createMocks();


  dependencies.authorize = async () =>
    false;


  const response =
    await handleRecipeImageRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 404);

  assert.equal(calls.length, 0);

  assert.equal(await response.text(), "");

});


/* =========================================================
   09 - SUCCESSFUL DELIVERY
========================================================= */

test("09 - Authorization precedes image download", async () => {

  const {
    dependencies,
    calls,
  } = createMocks();


  const response =
    await handleRecipeImageRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 200);

  assert.deepEqual(calls, [

    ["authorize", PATH],

    ["download", PATH],

  ]);

  assert.equal(

    response.headers.get("content-type"),

    "image/jpeg",

  );

  assert.deepEqual(

    new Uint8Array(
      await response.arrayBuffer(),
    ),

    new Uint8Array(
      await IMAGE.arrayBuffer(),
    ),

  );

});


/* =========================================================
   10 - CACHE PROTECTION
========================================================= */

test("10 - Image responses prevent shared caching", async () => {

  const { dependencies } = createMocks();


  const response =
    await handleRecipeImageRequest(

      createRequest(),

      dependencies,

    );

  assert.match(

    response.headers.get("cache-control"),

    /no-store/,

  );

  assert.equal(

    response.headers.get("cdn-cache-control"),

    "no-store",

  );

  assert.equal(

    response.headers.get("x-content-type-options"),

    "nosniff",

  );

  assert.equal(

    response.headers.get("vary"),

    "Cookie",

  );

});


/* =========================================================
   11 - MISSING IMAGE
========================================================= */

test("11 - Missing image returns 404", async () => {

  const { dependencies } = createMocks();

  dependencies.download = async () => null;


  const response =
    await handleRecipeImageRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 404);

});


/* =========================================================
   12 - IMAGE SIZE VALIDATION
========================================================= */

test("12 - Empty and oversized images rejected", async () => {

  const { dependencies } = createMocks();


  for (const size of [

    0,

    5 * 1024 * 1024 + 1,

  ]) {

    dependencies.download = async () =>

      new Blob([
        new Uint8Array(size),
      ]);


    const response =
      await handleRecipeImageRequest(

        createRequest(),

        dependencies,

      );

    assert.equal(response.status, 502);

  }

});


/* =========================================================
   13 - INVALID IMAGE SIGNATURE
========================================================= */

test("13 - Disguised HTML file rejected", async () => {

  const { dependencies } = createMocks();


  dependencies.download = async () =>

    new Blob(

      ["<html>Not an image</html>"],

      {
        type: "image/jpeg",
      },

    );


  const response =
    await handleRecipeImageRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 502);

});


/* =========================================================
   14 - STORAGE OR AUTHORIZATION ERROR
========================================================= */

test("14 - Internal errors never expose private details", async () => {

  const {
    dependencies,
    calls,
  } = createMocks();


  dependencies.authorize = async () => {

    throw new Error(
      "Private database error",
    );

  };


  const response =
    await handleRecipeImageRequest(

      createRequest(),

      dependencies,

    );

  assert.equal(response.status, 503);

  assert.equal(await response.text(), "");

  assert.equal(calls.length, 0);

  assert.match(

    response.headers.get("cache-control"),

    /no-store/,

  );

});