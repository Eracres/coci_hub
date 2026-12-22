import "server-only";
import { headers } from "next/headers";
import { getAppOrigin } from "@/lib/auth/email-confirmation";
import { assertPublicSupabaseKey } from "@/lib/supabase/public-key";

const testUrl = "https://vvceibaxtpljppibrwyk.supabase.co";
const compiledHost = "127.0.0.1:3100";

export async function isAdminEditorialB2Enabled() {
  const development = process.env.NODE_ENV === "development";
  const compiledTest =
    process.env.NODE_ENV === "production" &&
    process.env.COCIHUB_ADMIN_EDITORIAL_COMPILED_TEST_ENABLED === "1" &&
    process.env.COCIHUB_ADMIN_EDITORIAL_TEST_ENABLED !== "1" &&
    ![
      process.env.VERCEL,
      process.env.VERCEL_ENV,
      process.env.VERCEL_URL,
      process.env.CODESPACES,
      process.env.CODESPACE_NAME,
      process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN,
    ].some(Boolean);

  if (
    (!development && !compiledTest) ||
    (development && process.env.COCIHUB_ADMIN_EDITORIAL_TEST_ENABLED !== "1") ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "") !== testUrl
  ) return false;

  try {
    assertPublicSupabaseKey(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

    if (development) {
      const origin = await getAppOrigin();
      return origin === "http://localhost:3000" || origin === "http://127.0.0.1:3000";
    }

    // Additional request checks, NOT an authentication or network boundary.
    // The controlled launcher must bind next start to loopback only.
    // Keep the configured HTTPS application origin and existing admin/RPC checks.
    const request = await headers();
    const forwardedHost = request.get("x-forwarded-host");
    const forwardedPort = request.get("x-forwarded-port");
    const forwardedProto = request.get("x-forwarded-proto");
    const forwardedFor = request.get("x-forwarded-for");
    return (
      request.get("host") === compiledHost &&
      (forwardedHost === null || forwardedHost === compiledHost) &&
      (forwardedPort === null || forwardedPort === "3100") &&
      (forwardedProto === null || forwardedProto === "http") &&
      (forwardedFor === null || forwardedFor === "127.0.0.1" || forwardedFor === "::ffff:127.0.0.1") &&
      request.get("forwarded") === null
    );
  } catch {
    return false;
  }
}
