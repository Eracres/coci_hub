import test from "node:test";
import assert from "node:assert/strict";

import {
  resolveAppOrigin,
} from "../src/lib/auth/app-origin.ts";


test("Development localhost", () => {
  assert.equal(
    resolveAppOrigin({
      NODE_ENV: "development",
    }),
    "http://localhost:3000",
  );
});


test("Development configured local port", () => {
  assert.equal(
    resolveAppOrigin({
      NODE_ENV: "development",
      NEXT_PUBLIC_SITE_URL:
        "http://localhost:3001",
    }),
    "http://localhost:3001",
  );
});


test("Codespaces trusted origin", () => {
  assert.equal(
    resolveAppOrigin({
      NODE_ENV: "development",
      CODESPACE_NAME: "cocihub-test",
      GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:
        "app.github.dev",
      NEXT_PUBLIC_SITE_URL:
        "http://localhost:3000",
    }),
    "https://cocihub-test-3000.app.github.dev",
  );
});


test("Vercel preview origin", () => {
  assert.equal(
    resolveAppOrigin({
      NODE_ENV: "production",
      VERCEL_ENV: "preview",
      VERCEL_URL: "cocihub-test.vercel.app",
      NEXT_PUBLIC_SITE_URL:
        "https://example.com",
    }),
    "https://cocihub-test.vercel.app",
  );
});


test("Production configured origin", () => {
  assert.equal(
    resolveAppOrigin({
      NODE_ENV: "production",
      NEXT_PUBLIC_SITE_URL:
        "https://example.com/",
    }),
    "https://example.com",
  );
});


test("Missing production origin rejected", () => {
  assert.throws(() =>
    resolveAppOrigin({
      NODE_ENV: "production",
    }),
  );
});


test("Missing preview origin rejected", () => {
  assert.throws(() =>
    resolveAppOrigin({
      NODE_ENV: "production",
      VERCEL_ENV: "preview",
    }),
  );
});


const invalidProductionOrigins = [
  "http://example.com",
  "http://localhost:3000",
  "https://localhost",
  "javascript:alert(1)",
  "https://user:password@example.com",
  "https://example.com/auth",
  "https://example.com?redirect=other",
  "https://example.com#fragment",
  "not-a-url",
];


for (const origin of invalidProductionOrigins) {
  test(`Reject invalid origin: ${origin}`, () => {
    assert.throws(() =>
      resolveAppOrigin({
        NODE_ENV: "production",
        NEXT_PUBLIC_SITE_URL: origin,
      }),
    );
  });
}


test("Request header values are ignored", () => {
  assert.equal(
    resolveAppOrigin({
      NODE_ENV: "production",
      NEXT_PUBLIC_SITE_URL:
        "https://example.com",

      origin: "https://untrusted.example",
      host: "untrusted.example",
      "x-forwarded-host": "untrusted.example",
      "x-forwarded-proto": "http",
    }),
    "https://example.com",
  );
});