"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  EMAIL_CHANGE_PATH,
  createIsolatedEmailClient,
  getEmailChangeContext,
  isSupportedEmailAccount,
  normalizeChangeEmail,
} from "@/lib/auth/email-change";

export type EmailChangeState = {
  status: "idle" | "error" | "partial" | "complete";
  message: string;
};

const fail = (message: string): EmailChangeState => ({ status: "error", message });
const unavailable = () => fail("No se pudo autorizar la operación. Vuelve a iniciar sesión.");

function field(data: FormData, key: string): string | null {
  const values = data.getAll(key);
  return values.length === 1 && typeof values[0] === "string" ? values[0] : null;
}

async function sameOrigin(origin: string): Promise<boolean> {
  return (await headers()).get("origin") === origin;
}

export async function requestEmailChange(
  _previous: EmailChangeState, formData: FormData,
): Promise<EmailChangeState> {
  const context = await getEmailChangeContext();
  if (context.status !== "ready" || !await sameOrigin(context.config.origin)) return unavailable();
  const nextEmail = normalizeChangeEmail(field(formData, "newEmail"));
  const repeatedEmail = normalizeChangeEmail(field(formData, "repeatEmail"));
  const password = field(formData, "currentPassword");
  if (!nextEmail || nextEmail !== repeatedEmail || nextEmail === context.currentEmail) {
    return fail("Introduce una dirección nueva válida y repítela correctamente.");
  }
  if (!password || password.length > 1024) return fail("Introduce tu contraseña actual.");
  const isolated = createIsolatedEmailClient(context.config);
  let temporarySession = false;
  try {
    const { data: signedIn, error: signInError } = await isolated.auth.signInWithPassword({
      email: context.currentEmail, password,
    });
    temporarySession = Boolean(signedIn.session);
    if (
      signInError || !signedIn.session || !signedIn.user ||
      signedIn.user.id !== context.id || signedIn.session.user.id !== context.id ||
      normalizeChangeEmail(signedIn.user.email) !== context.currentEmail ||
      !isSupportedEmailAccount(signedIn.user)
    ) return fail("No se pudo verificar tu contraseña o tu cuenta.");

    const { data, error } = await isolated.auth.updateUser(
      { email: nextEmail },
      { emailRedirectTo: context.config.origin + EMAIL_CHANGE_PATH },
    );
    if (error) return fail("No se pudo solicitar el cambio. Comprueba los datos o espera antes de reintentar.");
    if (
      !data.user || data.user.id !== context.id ||
      normalizeChangeEmail(data.user.email) !== context.currentEmail ||
      normalizeChangeEmail(data.user.new_email) !== nextEmail
    ) return fail("No se pudo comprobar el estado pendiente del cambio. Revisa la configuración TEST antes de continuar.");
  } catch {
    return fail("No se pudo comprobar el resultado. Actualiza la página antes de reintentar.");
  } finally {
    if (temporarySession) {
      // Revoke only the isolated password session, never the existing browser session.
      try { await isolated.auth.signOut({ scope: "local" }); } catch { /* no raw auth details */ }
    }
  }
  revalidatePath(EMAIL_CHANGE_PATH);
  redirect(EMAIL_CHANGE_PATH);
}

export async function confirmEmailChange(
  _previous: EmailChangeState, formData: FormData,
): Promise<EmailChangeState> {
  const context = await getEmailChangeContext();
  if (context.status !== "ready" || !await sameOrigin(context.config.origin)) return unavailable();
  if (!context.pendingEmail) return fail("No hay ningún cambio pendiente. Actualiza la página.");
  const side = field(formData, "side");
  const token = field(formData, "token")?.trim();
  if ((side !== "current" && side !== "new") || !token || !/^\d{6,10}$/.test(token)) {
    return fail("Selecciona el buzón e introduce el código recibido.");
  }
  // Both addresses come from the server-validated account, not from the submitted form.
  const email = side === "current" ? context.currentEmail : context.pendingEmail;
  const isolated = createIsolatedEmailClient(context.config);
  let temporarySession = false;
  let finalConfirmed = false;
  try {
    const { data, error } = await isolated.auth.verifyOtp({ email, token, type: "email_change" });
    temporarySession = Boolean(data.session);
    if (error) return fail("Código incorrecto, utilizado o caducado. Comprueba el buzón seleccionado.");
    // Auth-js 2.112.2 deliberately returns both null for the provider's first confirmation.
    // It is not a successful change. Never synthesize a user or session.
    if (!data.user && !data.session) {
      return { status: "partial", message: "Primera confirmación recibida. Introduce el código del otro buzón; tu correo todavía no ha cambiado." };
    }
    if (
      !data.user || !data.session || data.user.id !== context.id ||
      data.session.user.id !== context.id ||
      normalizeChangeEmail(data.user.email) !== context.pendingEmail ||
      normalizeChangeEmail(data.session.user.email) !== context.pendingEmail
    ) return fail("No se pudo verificar la confirmación final. Actualiza la página y comprueba el estado.");
    // Re-read the provider account using the verified temporary session, not a local input.
    const { data: verified, error: readError } = await isolated.auth.getUser();
    if (readError || !verified.user || verified.user.id !== context.id ||
        normalizeChangeEmail(verified.user.email) !== context.pendingEmail ||
        Boolean(verified.user.new_email)) {
      return fail("No se pudo verificar el correo definitivo. Actualiza la página antes de reintentar.");
    }
    finalConfirmed = true;
  } catch {
    return fail("No se pudo comprobar el resultado. Actualiza la página antes de reintentar.");
  } finally {
    if (temporarySession) {
      // Never install the OTP session in the browser or switch accounts.
      try { await isolated.auth.signOut({ scope: "local" }); } catch { /* no raw auth details */ }
    }
  }
  if (!finalConfirmed) return fail("No se pudo completar la verificación.");
  // End the existing browser session only after confirmed change; other sessions are not revoked here.
  let browserSignedOut = false;
  try {
    const { error } = await context.supabase.auth.signOut({ scope: "local" });
    browserSignedOut = !error;
  } catch { /* show verified result and manual sign-out guidance */ }
  revalidatePath("/mi-cocihub/perfil");
  revalidatePath(EMAIL_CHANGE_PATH);
  if (browserSignedOut) redirect("/login");
  return { status: "complete", message: "Correo actualizado. Si la sesión sigue abierta, ciérrala manualmente y accede con tu nueva dirección." };
}
