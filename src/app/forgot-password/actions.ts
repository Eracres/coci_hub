"use server";

import { z } from "zod";
import { createPasswordRecoveryClient, getPasswordRecoveryConfig } from "@/lib/auth/password-recovery";

export type RecoveryRequestState = {
  status: "idle" | "error" | "accepted";
  message: string;
};

export async function requestPasswordRecovery(
  _previous: RecoveryRequestState,
  formData: FormData,
): Promise<RecoveryRequestState> {
  const config = await getPasswordRecoveryConfig();
  if (!config) return { status: "error", message: "La recuperación no está disponible en este entorno." };

  const emails = formData.getAll("email");
  const parsed = z.string().trim().toLowerCase().max(254).email().safeParse(emails.length === 1 ? emails[0] : null);
  if (!parsed.success) return { status: "error", message: "Introduce un correo electrónico válido." };

  const started = Date.now();
  try {
    const client = createPasswordRecoveryClient(config);
    // Keep the response identical for known/unknown accounts and provider
    // failures. No provider message, address, or secret is logged/returned.
    await client.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${config.origin}/auth/recovery`,
    });
  } catch {
    // Deliberately use the same public response as a completed request.
  }

  // A minimum response time reduces simple timing differences; it is not
  // full timing indistinguishability or a distributed abuse/rate limiter.
  await new Promise<void>((resolve) => setTimeout(resolve, Math.max(0, 900 - (Date.now() - started))));
  return {
    status: "accepted",
    message: "Si existe una cuenta asociada a ese correo y podemos procesar la solicitud, recibirás un enlace para recuperar tu contraseña.",
  };
}
