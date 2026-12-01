import test from "node:test";
import assert from "node:assert/strict";

import {
  foodCatalogSchema,
} from "../src/schemas/food-catalog-schema.ts";


const valid = {
  foodItemId: null,
  name: "Leche de vaca",
  slug: "leche-de-vaca",
  aliases: ["Leche entera"],
  keywords: [],
  allergenIds: [],
  isActive: true,
  markAllergensReviewed: false,
};


const cases = [

  ["Valid food", {}, true],

  ["Accented name",
    { name: "Puré de patata" }, true],

  ["Name length boundary",
    { name: "a".repeat(120) }, true],

  ["Name exceeds limit",
    { name: "a".repeat(121) }, false],

  ["Empty name",
    { name: "   " }, false],

  ["Symbol-only name",
    { name: "---" }, false],

  ["Control characters",
    { name: "Leche\tentera" }, false],

  ["Uppercase slug",
    { slug: "Leche" }, false],

  ["Repeated slug separator",
    { slug: "leche--entera" }, false],

  ["Slug length boundary",
    { slug: "a".repeat(140) }, true],

  ["Slug exceeds limit",
    { slug: "a".repeat(141) }, false],

  ["Empty alias",
    { aliases: [""] }, false],

  ["Alias length boundary",
    { aliases: ["a".repeat(160)] }, true],

  ["Alias exceeds limit",
    { aliases: ["a".repeat(161)] }, false],

  ["Symbol-only keyword",
    { keywords: ["***"] }, false],

  ["Malformed alias array",
    { aliases: "Leche" }, false],

  ["One hundred aliases",
    { aliases: Array.from(
      { length: 100 }, (_, i) => `Alias ${i}`
    ) }, true],

  ["Too many aliases",
    { aliases: Array.from(
      { length: 101 }, (_, i) => `Alias ${i}`
    ) }, false],

  ["Too many keywords",
    { keywords: Array.from(
      { length: 101 }, (_, i) => `Keyword ${i}`
    ) }, false],

  ["Invalid allergen UUID",
    { allergenIds: ["invalid"] }, false],

  ["Too many allergen identifiers",
    { allergenIds: Array(65).fill(
      "00000000-0000-4000-8000-000000000001"
    ) }, false],

  ["Invalid review boolean",
    { markAllergensReviewed: "true" }, false],

  ["Invalid active boolean",
    { isActive: "false" }, false],

  ["Invalid food UUID",
    { foodItemId: "invalid" }, false],

];


for (const [label, patch, expected] of cases) {

  test(label, () => {

    const result = foodCatalogSchema.safeParse({
      ...valid,
      ...patch,
    });

    assert.equal(
      result.success,
      expected,
    );

  });

}


test("Text fields are trimmed", () => {

  const result = foodCatalogSchema.parse({
    ...valid,
    name: "  Leche de vaca  ",
    slug: "  leche-de-vaca  ",
    aliases: ["  Leche entera  "],
  });

  assert.equal(result.name, "Leche de vaca");
  assert.equal(result.slug, "leche-de-vaca");
  assert.deepEqual(result.aliases, ["Leche entera"]);

});
