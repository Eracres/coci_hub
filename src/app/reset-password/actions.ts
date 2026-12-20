"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createPasswordRecoveryClient,
  getPasswordRecoveryConfig,
  passwordRecoveryValidation,
  RECOVERY_COOKIE,
  RECOVERY_RESULT_COOKIE,
  type RecoveryOutcome,
  recoveryCookieOptions,
  unpackRecoveryCookie,
} from "@/lib/auth/password-recovery";

export type ResetPasswordState = {
  status: "idle" | "error" | "expired" | "success" | "success-warning" | "retry";
  message: string;
};

export async function resetPassword(
  _previous: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const config = await getPasswordRecoveryConfig();
  if (!config) return { status: "expired", message: "La recuperación no está disponible en este entorno." };

  const store = await cookies();
  const pending = unpackRecoveryCookie(store.get(RECOVERY_COOKIE)?.value);
  const flows = formData.getAll("flow");
  // A different tab/link must not silently switch the account to reset.
  if (!pending || flows.length !== 1 || flows[0] !== pending.flow) {
    return { status: "expired", message: "El enlace ya no está disponible. Solicita uno nuevo." };
  }

  const passwords = formData.getAll("password");
  const confirmations = formData.getAll("confirmPassword");
  const password = passwords.length === 1 ? passwords[0] : null;
  const confirmation = confirmations.length === 1 ? confirmations[0] : null;
  const invalid = passwordRecoveryValidation(password, confirmation);
  if (invalid || typeof password !== "string") {
    return { status: "error", message: invalid ?? "Introduce una contraseña válida." };
  }

  // Only after syntactic validation and exact flow match. The cookie is a
  // temporary bearer token handoff, not proof of an authorized session.
  let client: ReturnType<typeof createPasswordRecoveryClient>;
  try {
    client = createPasswordRecoveryClient(config);
  } catch {
    return { status: "error", message: "No hemos podido preparar la recuperación. Inténtalo de nuevo." };
  }
  store.set(RECOVERY_COOKIE, "", recoveryCookieOptions(config.origin, 0));
  let recoverySession = false;
  let changed = false;
  let globallyRevoked = false;
  let outcome: RecoveryOutcome = "retry";

  try {
    const { data, error } = await client.auth.verifyOtp({
      token_hash: pending.token,
      type: "recovery",
    });
    recoverySession = Boolean(data.session?.access_token);
    if (error || !data.user || !data.session || !data.session.access_token ||
        data.session.user.id !== data.user.id) {
      outcome = "expired";
    } else {
      // This fresh, nonpersistent client is authenticated only by the
      // recovery OTP; the ordinary browser login cookie is never used.
      const result = await client.auth.updateUser({ password });
      if (!result.error && result.data.user?.id === data.user.id) {
        changed = true;
        outcome = "success";
      }
    }
  } catch {
    outcome = "retry";
  } finally {
    if (recoverySession) {
      try {
        const { error } = await client.auth.signOut({ scope: changed ? "global" : "local" });
        globallyRevoked = changed && !error;
      } catch {
        // Never expose provider details or revoke an unrelated browser session.
      }
    }
  }

  if (changed && !globallyRevoked) {
    outcome = "success-warning";
  }
  // A cookie mutation re-renders the current route in Next. Keep a short,
  // presentation-only result so the token-free GET cannot misreport success
  // as an expired flow. This cookie never confers recovery authorization.
  store.set(RECOVERY_RESULT_COOKIE, outcome, recoveryCookieOptions(config.origin, 120));
  redirect("/reset-password");
}
