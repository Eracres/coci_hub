import test from "node:test";
import assert from "node:assert/strict";

import {
  allergenCoverageSchema,
  getAllergenCoverageMessage,
  ALLERGEN_SAFETY_NOTICE,
} from "../src/lib/recipes/allergen-coverage.ts";


const incomplete = {

  total: 4,

  matchedReviewed: 2,

  matchedPendingReview: 1,

  unknown: 1,

  ambiguous: 0,

  invalid: 0,

};


test("Valid incomplete coverage is accepted", () => {

  assert.equal(
    allergenCoverageSchema.safeParse(incomplete).success,
    true,
  );

});


test("Invalid coverage totals are rejected", () => {

  for (const patch of [
    { total: 5 },
    { unknown: -1 },
    { matchedReviewed: 2.5 },
    { invalid: 1 },
  ]) {

    assert.equal(
      allergenCoverageSchema.safeParse({
        ...incomplete,
        ...patch,
      }).success,
      false,
    );

  }

});


test("Incomplete coverage is explicitly communicated", () => {

  assert.match(
    getAllergenCoverageMessage(incomplete, 4),
    /incompleta.*2 de 4/,
  );

});


test("Unavailable coverage fails conservatively", () => {

  assert.match(
    getAllergenCoverageMessage(null, 4),
    /No se ha podido verificar/,
  );

});


test("Ingredient count mismatch fails conservatively", () => {

  assert.match(
    getAllergenCoverageMessage(incomplete, 5),
    /No se ha podido verificar/,
  );

});


test("Empty ingredients are not complete coverage", () => {

  const coverage = allergenCoverageSchema.parse({
    total: 0,
    matchedReviewed: 0,
    matchedPendingReview: 0,
    unknown: 0,
    ambiguous: 0,
    invalid: 0,
  });

  assert.match(
    getAllergenCoverageMessage(coverage, 0),
    /No hay ingredientes/,
  );

});


test("Full catalog review is not an allergen-free claim", () => {

  const coverage = allergenCoverageSchema.parse({
    total: 4,
    matchedReviewed: 4,
    matchedPendingReview: 0,
    unknown: 0,
    ambiguous: 0,
    invalid: 0,
  });

  assert.match(
    getAllergenCoverageMessage(coverage, 4),
    /no certifica la ausencia de alérgenos/,
  );

});


test("Universal safety warning remains explicit", () => {

  assert.match(
    ALLERGEN_SAFETY_NOTICE,
    /no garantiza/,
  );

  assert.match(
    ALLERGEN_SAFETY_NOTICE,
    /contaminación cruzada/,
  );

});
