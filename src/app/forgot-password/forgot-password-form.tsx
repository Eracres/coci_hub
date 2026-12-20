"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Mail } from "lucide-react";
import Link from "next/link";
import { requestPasswordRecovery, type RecoveryRequestState } from "./actions";

const initialState: RecoveryRequestState = { status: "idle", message: "" };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordRecovery, initialState);
  const accepted = state.status === "accepted";

  return (
    <>
      {state.status !== "idle" && (
        <div role={accepted ? "status" : "alert"} className={`mb-4 flex gap-3 rounded-xl border p-4 text-sm leading-6 ${accepted ? "border-success/30 bg-success/10" : "border-error/30 bg-error/10"}`}>
          {accepted ? <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" /> : <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-error" />}
          <div>
            <p>{state.message}</p>
            {accepted && <p className="mt-2 text-muted-foreground">Revisa también el correo no deseado. Si no llega, espera unos minutos antes de volver a intentarlo.</p>}
          </div>
        </div>
      )}
      {!accepted && (
        <form action={formAction} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium">Correo electrónico</label>
            <input id="email" name="email" type="email" autoComplete="email" maxLength={254} required disabled={pending} placeholder="tu@email.com" className="w-full rounded-xl border border-border bg-page px-4 py-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
          </div>
          <button type="submit" disabled={pending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-hover px-5 py-3.5 text-sm font-semibold text-inverse hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
            {pending ? <Loader2 aria-hidden="true" className="size-5 animate-spin" /> : <Mail aria-hidden="true" className="size-5" />}
            {pending ? "Procesando solicitud..." : "Enviar enlace de recuperación"}
          </button>
        </form>
      )}
      <p className="mt-5 border-t border-border pt-4 text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-semibold text-brand-hover underline-offset-4 hover:underline">Volver a iniciar sesión</Link>
      </p>
    </>
  );
}
