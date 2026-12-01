import test from "node:test";
import assert from "node:assert/strict";

import {
  parseCatalogSearchParams,
  adminFoodCatalogDataSchema,
} from "../src/schemas/admin-food-catalog-query-schema.ts";


const uuid = "00000000-0000-4000-8000-000000000001";


test("Default catalog search parameters", () => {

  assert.deepEqual(
    parseCatalogSearchParams({}),
    {
      query: "",
      status: "all",
      requestedPage: 1,
      selectedId: null,
      editId: "",
    },
  );

});


test("Valid filters and page are preserved", () => {

  const result = parseCatalogSearchParams({
    q: "  leche  ",
    status: "reviewed",
    page: "3",
    edit: uuid,
  });

  assert.equal(result.query, "leche");
  assert.equal(result.status, "reviewed");
  assert.equal(result.requestedPage, 3);
  assert.equal(result.selectedId, uuid);

});


test("Invalid page numbers fall back to page one", () => {

  for (const page of [
    "0", "-1", "1.5", "abc", "1e2",
    "2147483648", "99999999999999999999",
  ]) {
    assert.equal(
      parseCatalogSearchParams({ page }).requestedPage,
      1,
    );
  }

});


test("Invalid status and editor identifier are sanitized", () => {

  const result = parseCatalogSearchParams({
    status: "invalid",
    edit: "invalid",
  });

  assert.equal(result.status, "all");
  assert.equal(result.selectedId, null);
  assert.equal(result.editId, "");

});


test("Search length and repeated URL parameters", () => {

  const result = parseCatalogSearchParams({
    q: ["a".repeat(200), "ignored"],
    page: ["2", "3"],
  });

  assert.equal(result.query.length, 160);
  assert.equal(result.requestedPage, 2);

});


test("New editor remains available independently", () => {

  const result = parseCatalogSearchParams({
    edit: "new",
    page: "2",
  });

  assert.equal(result.editId, "new");
  assert.equal(result.selectedId, null);
  assert.equal(result.requestedPage, 2);

});


const emptyResponse = {
  items: [],
  selectedItem: null,
  allergens: [],
  statistics: {
    total: 38,
    pending: 35,
    reviewed: 3,
    inactive: 0,
  },
  filteredTotal: 0,
  page: 1,
  pageSize: 25,
  pageCount: 1,
};


test("Empty filtered response preserves global statistics", () => {

  assert.equal(
    adminFoodCatalogDataSchema.safeParse(
      emptyResponse,
    ).success,
    true,
  );

});


test("Inconsistent pagination responses are rejected", () => {

  for (const patch of [
    { page: 2 },
    { pageCount: 0 },
    { pageSize: 100 },
    { filteredTotal: 1 },
    { filteredTotal: 50, pageCount: 2 },
    {
      statistics: {
        ...emptyResponse.statistics,
        pending: 36,
      },
    },
  ]) {
    assert.equal(
      adminFoodCatalogDataSchema.safeParse({
        ...emptyResponse,
        ...patch,
      }).success,
      false,
    );
  }

});
