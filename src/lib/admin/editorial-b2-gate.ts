import "server-only";
import { getAppOrigin } from "@/lib/auth/email-confirmation";
import { assertPublicSupabaseKey } from "@/lib/supabase/public-key";

export async function isAdminEditorialB2Enabled() {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.COCIHUB_ADMIN_EDITORIAL_TEST_ENABLED !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "") !== "https://vvceibaxtpljppibrwyk.supabase.co"
  ) return false;
  try {
    assertPublicSupabaseKey(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
    const origin = await getAppOrigin();
    return origin === "http://localhost:3000" || origin === "http://127.0.0.1:3000";
  } catch {
    return false;
  }
}
