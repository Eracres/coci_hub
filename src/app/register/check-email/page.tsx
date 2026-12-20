import {
  AlertCircle,
  CheckCircle2,
  MailCheck,
} from "lucide-react";

import Link from "next/link";
import { AuthEditorialShell } from "@/components/auth/auth-editorial-shell";

import {
  cookies,
} from "next/headers";

import {
  PENDING_CONFIRMATION_EMAIL_COOKIE,
} from "@/lib/auth/email-confirmation";

import {
  resendConfirmationAction,
} from "./actions";


type CheckEmailPageProps = {
  searchParams:
    Promise<{
      sent?:
        string;

      error?:
        string;
    }>;
};


function maskEmail(
  email:
    string,
) {
  const [
    localPart,
    domain,
  ] =
    email.split(
      "@",
    );


  if (
    !localPart ||
    !domain
  ) {
    return "dirección no disponible";
  }


  if (
    localPart.length <=
    2
  ) {
    return `${localPart[0] ?? "*"}***@${domain}`;
  }


  return `${localPart[0]}***${localPart.at(-1)}@${domain}`;
}


export default async function CheckEmailPage({
  searchParams,
}: CheckEmailPageProps) {
  const params =
    await searchParams;


  const cookieStore =
    await cookies();


  const pendingEmail =
    cookieStore.get(
      PENDING_CONFIRMATION_EMAIL_COOKIE,
    )
      ?.value
      ?.trim()
      .toLowerCase() ??
    "";


  const resendSucceeded =
    params.sent ===
    "1";


  const confirmationFailed =
    params.error ===
    "invalid-or-expired";


  const resendFailed =
    params.error ===
    "resend-failed";


  const emailRequired =
    params.error ===
    "email-required";


  const errorMessage = confirmationFailed
    ? "El enlace de confirmación no es válido o ha caducado. Solicita uno nuevo."
    : resendFailed
      ? "No hemos podido reenviar el correo. Espera unos segundos e inténtalo de nuevo."
      : emailRequired
        ? "Introduce el correo con el que creaste tu cuenta."
        : null;

  return (
    <AuthEditorialShell
      artwork="rustic-pantry"
      title="Revisa tu correo"
      description="Confirma tu dirección de correo electrónico para activar tu cuenta."
      storyTitle="Un paso más para empezar."
      storyDescription="Confirma tu correo para acceder a tu espacio personal."
      headingIcon={<div className="mb-4 grid size-14 place-items-center rounded-2xl bg-brand/10 text-brand-hover"><MailCheck aria-hidden="true" className="size-7" /></div>}
    >
      {errorMessage ? (
        <div role="alert" className="flex gap-3 rounded-xl border border-error/30 bg-error/10 p-4 text-sm text-foreground">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-error" />
          <p>{errorMessage}</p>
        </div>
      ) : resendSucceeded ? (
        <div role="status" className="flex gap-3 rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-foreground">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
          <div>
            <p className="font-semibold">Solicitud de reenvío recibida</p>
            <p className="mt-1 leading-6">Si tienes una cuenta pendiente, recibirás otro enlace de confirmación.</p>
          </div>
        </div>
      ) : (
        <div className="flex gap-3 rounded-xl border border-border bg-page-muted p-4 text-sm">
          <MailCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-hover" />
          <div>
            <p className="font-semibold">{pendingEmail ? "Confirmación pendiente" : "Confirma tu dirección"}</p>
            <p className="mt-1 leading-6 text-muted-foreground">Si tienes una cuenta pendiente, abre el correo y pulsa «Confirmar mi cuenta».</p>
          </div>
        </div>
      )}
      {pendingEmail && (
        <p className="mt-3 break-all text-sm text-muted-foreground">
          Correo pendiente: <strong className="text-foreground">{maskEmail(pendingEmail)}</strong>
        </p>
      )}
      <div className="mt-6">
        <p className="text-sm font-semibold">¿No encuentras el correo?</p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Revisa también las carpetas de spam, promociones o correo no deseado. Si lo necesitas, solicita un nuevo enlace.</p>
        <form action={resendConfirmationAction} className="mt-4 space-y-4">
          {!pendingEmail && (
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium">Correo electrónico</label>
              <input id="email" name="email" type="email" autoComplete="email" required placeholder="tu@email.com" className="w-full rounded-xl border border-border bg-page px-4 py-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/15" />
            </div>
          )}
          <button type="submit" className="inline-flex w-full items-center justify-center rounded-xl bg-brand-hover px-5 py-3.5 text-sm font-semibold text-inverse transition hover:opacity-90">
            Reenviar correo de confirmación
          </button>
        </form>
      </div>
      <p className="mt-5 border-t border-border pt-4 text-center text-sm text-muted-foreground">
        ¿Ya has confirmado tu cuenta?{" "}
        <Link href="/login" className="font-semibold text-brand-hover underline-offset-4 hover:underline">Iniciar sesión</Link>
      </p>
    </AuthEditorialShell>
  );
}
