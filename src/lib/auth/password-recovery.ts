import "server-only";

import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getAppOrigin } from "@/lib/auth/email-confirmation";
import { assertPublicSupabaseKey } from "@/lib/supabase/public-key";

// Temporary TEST-only release gate; production requires a separate reviewed rollout.
const TEST_URL = "https://vvceibaxtpljppibrwyk.supabase.co";
const TEST_ORIGINS = new Set(["http://localhost:3000", "http://127.0.0.1:3000"]);

export type PasswordRecoveryConfig = {
  origin: string;
  url: string;
  key: string;
};

export async function getPasswordRecoveryConfig(): Promise<PasswordRecoveryConfig | null> {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.COCIHUB_PASSWORD_RECOVERY_TEST_ENABLED !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "") !== TEST_URL
  ) return null;

  try {
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    assertPublicSupabaseKey(key);
    const origin = await getAppOrigin();
    if (!TEST_ORIGINS.has(origin)) return null;
    return { origin, url: TEST_URL, key };
  } catch {
    return null;
  }
}

// Never reuse the browser's Supabase session for a recovery exchange.
export function createPasswordRecoveryClient(config: PasswordRecoveryConfig) {
  return createClient(config.url, config.key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
      flowType: "implicit",
    },
  });
}

export const RECOVERY_COOKIE = "cocihub_password_recovery";
export const RECOVERY_RESULT_COOKIE = "cocihub_password_recovery_result";
export type RecoveryOutcome = "expired" | "retry" | "success" | "success-warning";

export function recoveryOutcomeMessage(value: unknown): { status: RecoveryOutcome; message: string } | null {
  switch (value) {
    case "expired":
      return { status: value, message: "El enlace no es válido, ha caducado o ya se ha utilizado. Solicita uno nuevo." };
    case "retry":
      return { status: value, message: "No hemos podido confirmar el cambio de contraseña. El enlace puede haber sido consumido. Intenta iniciar sesión con la nueva contraseña o solicita otro enlace." };
    case "success":
      return { status: value, message: "Tu contraseña se ha actualizado. Ya puedes iniciar sesión con la nueva contraseña." };
    case "success-warning":
      return { status: value, message: "La contraseña se ha actualizado, pero no hemos podido confirmar el cierre de las demás sesiones. Inicia sesión con tu nueva contraseña." };
    default:
      return null;
  }
}
export const RECOVERY_PATH = "/reset-password";
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,512}$/;
const FLOW_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export function validRecoveryToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

export function recoveryCookieOptions(origin: string, maxAge = 600) {
  return {
    httpOnly: true,
    secure: new URL(origin).protocol === "https:",
    sameSite: "lax" as const,
    path: RECOVERY_PATH,
    maxAge,
  };
}

export function packRecoveryCookie(token: string) {
  if (!validRecoveryToken(token)) throw new Error("Invalid recovery token");
  return `${randomUUID()}.${token}`;
}

export function unpackRecoveryCookie(value: unknown): { flow: string; token: string } | null {
  if (typeof value !== "string" || value.length > 549) return null;
  const [flow, token, extra] = value.split(".");
  if (extra !== undefined || !FLOW_PATTERN.test(flow ?? "") || !validRecoveryToken(token)) return null;
  return { flow, token };
}

export function readRecoveryParams(params: URLSearchParams) {
  if (params.getAll("type").length !== 1 || params.get("type") !== "recovery" ||
      params.getAll("token_hash").length !== 1) return null;
  // No user-controlled return URL, code, or extra parameters.
  let extra = false;
  params.forEach((_value, key) => { if (key !== "type" && key !== "token_hash") extra = true; });
  if (extra) return null;
  const token = params.get("token_hash");
  return validRecoveryToken(token) ? token : null;
}

export function passwordRecoveryValidation(password: unknown, confirmation: unknown): string | null {
  if (typeof password !== "string" || password.length < 8 ||
      password.length > 72 || Buffer.byteLength(password, "utf8") > 72 ||
      /\u0000/.test(password)) {
    return "La contraseña debe tener entre 8 caracteres y un máximo de 72 bytes.";
  }
  if (typeof confirmation !== "string" || password !== confirmation) {
    return "Las contraseñas no coinciden.";
  }
  return null;
}
