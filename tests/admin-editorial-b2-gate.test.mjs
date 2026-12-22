import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { assertPublicSupabaseKey } from "../src/lib/supabase/public-key.ts";

const source = readFileSync(new URL("../src/lib/admin/editorial-b2-gate.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const config = {
  NODE_ENV: "production",
  COCIHUB_ADMIN_EDITORIAL_COMPILED_TEST_ENABLED: "1",
  COCIHUB_ADMIN_EDITORIAL_TEST_ENABLED: "0",
  NEXT_PUBLIC_SUPABASE_URL: "https://vvceibaxtpljppibrwyk.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
};
const direct = { host: "127.0.0.1:3100" };

function fixture(environment = {}, request = direct, origin = "http://localhost:3000") {
  const calls = { headers: 0, origin: 0 };
  const mod = { exports: {} };
  const env = { ...config, ...environment };
  const deps = {
    "server-only": {},
    "next/headers": {
      async headers() {
        calls.headers++;
        if (request instanceof Error) throw request;
        return new Headers(request);
      },
    },
    "@/lib/auth/email-confirmation": {
      async getAppOrigin() {
        calls.origin++;
        if (origin instanceof Error) throw origin;
        return origin;
      },
    },
    "@/lib/supabase/public-key": { assertPublicSupabaseKey },
  };

  new Function("require", "module", "exports", "process", compiled)(
    name => {
      assert.ok(Object.hasOwn(deps, name), "Unexpected gate dependency");
      return deps[name];
    },
    mod,
    mod.exports,
    { env },
  );
  return { enabled: mod.exports.isAdminEditorialB2Enabled, calls };
}

test("B2-G01 compiled local TEST opt-in permits direct request without changing app origin", async () => {
  const f = fixture({}, direct, new Error("Production origin must not be used by this branch"));
  assert.equal(await f.enabled(), true);
  assert.deepEqual(f.calls, { headers: 1, origin: 0 });
});

test("B2-G02 compiled TEST accepts matching local forwarded values", async () => {
  const f = fixture({}, { ...direct, "x-forwarded-host": direct.host, "x-forwarded-port": "3100", "x-forwarded-proto": "http", "x-forwarded-for": "127.0.0.1" });
  assert.equal(await f.enabled(), true);
});

test("B2-G03 compiled TEST accepts mapped IPv4 loopback", async () => {
  assert.equal(await fixture({}, { ...direct, "x-forwarded-for": "::ffff:127.0.0.1" }).enabled(), true);
});

for (const [label, env] of [
  ["missing compiled opt-in", { COCIHUB_ADMIN_EDITORIAL_COMPILED_TEST_ENABLED: undefined }],
  ["disabled compiled opt-in", { COCIHUB_ADMIN_EDITORIAL_COMPILED_TEST_ENABLED: "0" }],
  ["invalid compiled opt-in", { COCIHUB_ADMIN_EDITORIAL_COMPILED_TEST_ENABLED: "true" }],
  ["legacy DEV opt-in alone", { COCIHUB_ADMIN_EDITORIAL_COMPILED_TEST_ENABLED: undefined, COCIHUB_ADMIN_EDITORIAL_TEST_ENABLED: "1" }],
  ["both opt-ins in production", { COCIHUB_ADMIN_EDITORIAL_TEST_ENABLED: "1" }],
  ["non-TEST URL", { NEXT_PUBLIC_SUPABASE_URL: "https://other.supabase.co" }],
  ["missing URL", { NEXT_PUBLIC_SUPABASE_URL: undefined }],
  ["privileged public key", { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_fixture" }],
  ["missing publishable key", { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: undefined }],
  ["malformed publishable key", { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "legacy" }],
  ["Vercel marker", { VERCEL: "1" }],
  ["Vercel environment", { VERCEL_ENV: "production" }],
  ["Vercel host", { VERCEL_URL: "example.vercel.app" }],
  ["Codespaces marker", { CODESPACES: "true" }],
  ["Codespace name", { CODESPACE_NAME: "example" }],
  ["Codespace domain", { GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: "app.github.dev" }],
  ["unsupported NODE_ENV", { NODE_ENV: "test" }],
]) {
  test("B2 blocked before request context: " + label, async () => {
    const f = fixture(env);
    assert.equal(await f.enabled(), false);
    assert.deepEqual(f.calls, { headers: 0, origin: 0 });
  });
}

for (const [label, request] of [
  ["missing host", {}],
  ["external host", { host: "www.example.test" }],
  ["wrong port", { host: "127.0.0.1:3000" }],
  ["localhost is not the compiled launcher address", { host: "localhost:3100" }],
  ["multiple hosts", { host: "127.0.0.1:3100, example.test" }],
  ["external forwarded host", { ...direct, "x-forwarded-host": "example.test" }],
  ["wrong forwarded port", { ...direct, "x-forwarded-port": "443" }],
  ["HTTPS forwarded proto", { ...direct, "x-forwarded-proto": "https" }],
  ["external forwarded address", { ...direct, "x-forwarded-for": "192.0.2.1" }],
  ["multi-hop forwarded chain", { ...direct, "x-forwarded-for": "127.0.0.1, 192.0.2.1" }],
  ["Forwarded proxy header", { ...direct, forwarded: "host=example.test" }],
  ["request context failure", new Error("No request")],
]) {
  test("B2 compiled request denied: " + label, async () => {
    const f = fixture({}, request);
    assert.equal(await f.enabled(), false);
    assert.deepEqual(f.calls, { headers: 1, origin: 0 });
  });
}

const dev = { NODE_ENV: "development", COCIHUB_ADMIN_EDITORIAL_COMPILED_TEST_ENABLED: undefined, COCIHUB_ADMIN_EDITORIAL_TEST_ENABLED: "1" };
for (const origin of ["http://localhost:3000", "http://127.0.0.1:3000"]) {
  test("B2 preserves original DEV origin: " + origin, async () => {
    const f = fixture(dev, {}, origin);
    assert.equal(await f.enabled(), true);
    assert.deepEqual(f.calls, { headers: 0, origin: 1 });
  });
}

test("B2 DEV rejects non-loopback origin", async () => {
  const f = fixture(dev, {}, "https://example.test");
  assert.equal(await f.enabled(), false);
  assert.deepEqual(f.calls, { headers: 0, origin: 1 });
});

test("B2 DEV rejects origin resolution failure", async () => {
  const f = fixture(dev, {}, new Error("Invalid origin"));
  assert.equal(await f.enabled(), false);
  assert.deepEqual(f.calls, { headers: 0, origin: 1 });
});

test("B2 compiled flag cannot substitute for DEV flag", async () => {
  const f = fixture({ NODE_ENV: "development", COCIHUB_ADMIN_EDITORIAL_TEST_ENABLED: "0" });
  assert.equal(await f.enabled(), false);
  assert.deepEqual(f.calls, { headers: 0, origin: 0 });
});
