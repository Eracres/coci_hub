import test from "node:test";
import assert from "node:assert/strict";

import {
  recipeAdditionalInfoSchema,
} from "../src/schemas/recipe-additional-info-schema.ts";

const base = {
  tips: "",
  substitutions: "",
  storage: "",
  freezing: "",
  reheating: "",
  sourceType: "",
  sourceTitle: "",
  sourceAuthor: "",
  sourcePage: "",
  sourceUrl: "",
  sourceNotes: "",
};

const validUrls = [
  ["Empty URL", ""],
  ["HTTP", "http://example.com"],
  ["HTTPS", "https://example.com/recipe?x=1#step"],
  ["Uppercase protocol and port", "HTTPS://example.com:443/a"],
  ["IPv6", "https://[::1]:8080/a"],
  ["International domain", "https://españa.es/receta"],
];

const invalidUrls = [
  ["JavaScript", "javascript:alert(1)"],
  ["Data URL", "data:text/html,test"],
  ["FTP", "ftp://example.com"],
  ["Missing host", "https://"],
  ["Embedded credentials", "https://user@example.com"],
  ["Internal whitespace", "https://example.com/a b"],
  ["Backslash", "https://example.com\\test"],
  ["Protocol relative", "//example.com"],
  ["Missing slashes", "https:example.com"],
  ["Invalid port", "https://example.com:99999"],
  ["Malformed IPv6", "https://[:::1]/"],
];

for (const [label, sourceUrl] of validUrls) {
  test(`Accept ${label}`, () => {
    const result = recipeAdditionalInfoSchema.safeParse({
      ...base,
      sourceUrl,
    });

    assert.equal(result.success, true);
  });
}

for (const [label, sourceUrl] of invalidUrls) {
  test(`Reject ${label}`, () => {
    const result = recipeAdditionalInfoSchema.safeParse({
      ...base,
      sourceUrl,
    });

    assert.equal(result.success, false);
  });
}

test("Source URL length boundary", () => {
  const valid = "https://example.com/".padEnd(2000, "a");
  const invalid = valid + "a";

  assert.equal(
    recipeAdditionalInfoSchema.safeParse({
      ...base,
      sourceUrl: valid,
    }).success,
    true,
  );

  assert.equal(
    recipeAdditionalInfoSchema.safeParse({
      ...base,
      sourceUrl: invalid,
    }).success,
    false,
  );
});
