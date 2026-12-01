import test from "node:test";
import assert from "node:assert/strict";

import {
  recipeAllergensSchema,
} from "../src/schemas/recipe-allergens-schema.ts";


const id = "abcdefab-1234-4123-8123-123456789abc";


test("Empty manual evidence is valid", () => {

  assert.equal(
    recipeAllergensSchema.safeParse({
      allergens: [],
    }).success,
    true,
  );

});


test("Valid presence and possible declarations", () => {

  assert.equal(
    recipeAllergensSchema.safeParse({
      allergens: [
        { allergenId: id, presence: "present" },
        {
          allergenId: "abcdefab-1234-4123-8123-123456789abd",
          presence: "possible",
        },
      ],
    }).success,
    true,
  );

});


test("Invalid presence is rejected", () => {

  assert.equal(
    recipeAllergensSchema.safeParse({
      allergens: [
        { allergenId: id, presence: "absent" },
      ],
    }).success,
    false,
  );

});


test("Duplicate UUIDs are rejected", () => {

  assert.equal(
    recipeAllergensSchema.safeParse({
      allergens: [
        { allergenId: id, presence: "present" },
        { allergenId: id, presence: "possible" },
      ],
    }).success,
    false,
  );

});


test("Case-variant UUID duplicates are rejected", () => {

  assert.equal(
    recipeAllergensSchema.safeParse({
      allergens: [
        { allergenId: id, presence: "present" },
        {
          allergenId: id.toUpperCase(),
          presence: "possible",
        },
      ],
    }).success,
    false,
  );

});


test("Manual allergen collection limit", () => {

  const allergens = Array.from(
    { length: 65 },
    (_, i) => ({
      allergenId:
        "00000000-0000-4000-8000-" +
        String(i + 1).padStart(12, "0"),
      presence: "possible",
    }),
  );

  assert.equal(
    recipeAllergensSchema.safeParse({
      allergens: allergens.slice(0, 64),
    }).success,
    true,
  );

  assert.equal(
    recipeAllergensSchema.safeParse({
      allergens,
    }).success,
    false,
  );

});
