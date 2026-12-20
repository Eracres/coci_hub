import "server-only";

import { createClient as createSupabaseClient, type User } from "@supabase/supabase-js";
import { getAppOrigin } from "@/lib/auth/email-confirmation";
import { assertPublicSupabaseKey } from "@/lib/supabase/public-key";
import { createClient } from "@/lib/supabase/server";

export const EMAIL_CHANGE_PATH = "/mi-cocihub/perfil/cambiar-correo";
const TEST_URL = "https://vvceibaxtpljppibrwyk.supabase.co";
const LOCAL_ORIGIN = "http://localhost:3000";

export type EmailChangeConfig = {
  url: string;
  key: string;
  origin: string;
};

// The provider's Secure email change setting is an additional manual TEST gate.
export async function getEmailChangeTestConfig(): Promise<EmailChangeConfig | null> {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.COCIHUB_EMAIL_CHANGE_TEST_ENABLED !== "1" ||
    ![TEST_URL, TEST_URL + "/"].includes(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")
  ) return null;
  try {
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    assertPublicSupabaseKey(key);
    const origin = await getAppOrigin();
    if (origin !== LOCAL_ORIGIN) return null;
    return { url: TEST_URL, key, origin };
  } catch {
    return null;
  }
}

export function normalizeChangeEmail(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 254 || /[\u0000-\u001f\u007f]/.test(value)) return null;
  const email = value.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export function isSupportedEmailAccount(user: User): boolean {
  // Deliberately exclude OAuth-linked, SSO, anonymous and MFA accounts from this first TEST flow.
  return Boolean(
    user.email_confirmed_at &&
    !user.is_anonymous && !user.is_sso_user &&
    Array.isArray(user.app_metadata.providers) &&
    user.app_metadata.providers.length === 1 &&
    user.app_metadata.providers[0] === "email" &&
    user.identities?.length === 1 &&
    user.identities[0].provider === "email" &&
    !user.factors?.length
  );
}

export function createIsolatedEmailClient(config: EmailChangeConfig) {
  return createSupabaseClient(config.url, config.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      flowType: "implicit",
    },
  });
}

type UnavailableContext = {
  status: "disabled" | "guest" | "unsupported" | "unavailable";
};
type ReadyContext = {
  status: "ready";
  config: EmailChangeConfig;
  supabase: Awaited<ReturnType<typeof createClient>>;
  id: string;
  currentEmail: string;
  pendingEmail: string | null;
};

export async function getEmailChangeContext(): Promise<UnavailableContext | ReadyContext> {
  const config = await getEmailChangeTestConfig();
  if (!config) return { status: "disabled" };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    const user = data.user;
    if (error || !user) return { status: "guest" };
    const currentEmail = normalizeChangeEmail(user.email);
    if (!currentEmail || !isSupportedEmailAccount(user)) return { status: "unsupported" };
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("username, role")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError || !profile) return { status: "unavailable" };
    if (profile.role !== "user" || !profile.username) return { status: "unsupported" };
    const pendingEmail = normalizeChangeEmail(user.new_email);
    return {
      status: "ready", config, supabase, id: user.id, currentEmail,
      pendingEmail: pendingEmail !== currentEmail ? pendingEmail : null,
    };
  } catch {
    return { status: "unavailable" };
  }
}
