"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import { resetPassword, type ResetPasswordState } from "./actions";

const initialState: ResetPasswordState = { status: "idle", message: "" };

function PasswordField({ name, label, pending }: { name: string; label: string; pending: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium">{label}</label>
      <div className="relative">
        <input id={name} name={name} type={visible ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={72} required disabled={pending} className="w-full rounded-xl border border-border bg-page px-4 py-3 pr-12 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
        <button type="button" aria-label={visible ? `Ocultar: ${label}` : `Mostrar: ${label}`} aria-pressed={visible} disabled={pending} onClick={() => setVisible((previous) => !previous)} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-foreground hover:text-foreground">
          {visible ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
        </button>
      </div>
    </div>
  );
}

export function ResetPasswordForm({ flow }: { flow: string }) {
  const [state, formAction, pending] = useActionState(resetPassword, initialState);
  const success = state.status === "success" || state.status === "success-warning";
  const finished = success || state.status === "expired" || state.status === "retry";
  return (
    <>
      {state.status !== "idle" && (
        <div role={success ? "status" : "alert"} className={`mb-4 flex gap-3 rounded-xl border p-4 text-sm leading-6 ${state.status === "success" ? "border-success/30 bg-success/10" : "border-error/30 bg-error/10"}`}>
          {state.status === "success" ? <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" /> : <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-error" />}
          <p>{state.message}</p>
        </div>
      )}
      {!finished && (
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="flow" value={flow} />
          <PasswordField name="password" label="Nueva contraseña" pending={pending} />
          <p className="-mt-2 text-xs text-muted-foreground">Mínimo 8 caracteres y máximo 72 bytes.</p>
          <PasswordField name="confirmPassword" label="Repite la contraseña" pending={pending} />
          <button type="submit" disabled={pending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-hover px-5 py-3.5 text-sm font-semibold text-inverse hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
            {pending ? <Loader2 aria-hidden="true" className="size-5 animate-spin" /> : <LockKeyhole aria-hidden="true" className="size-5" />}
            {pending ? "Guardando contraseña..." : "Guardar nueva contraseña"}
          </button>
        </form>
      )}
      {success ? (
        <Link href="/login" className="inline-flex w-full justify-center rounded-xl bg-brand-hover px-5 py-3.5 text-sm font-semibold text-inverse hover:opacity-90">Iniciar sesión</Link>
      ) : (
        <p className="mt-5 border-t border-border pt-4 text-center text-sm text-muted-foreground">
          <Link href="/forgot-password" className="font-semibold text-brand-hover underline-offset-4 hover:underline">Solicitar otro enlace</Link>
          {" · "}
          <Link href="/login" className="font-semibold text-brand-hover underline-offset-4 hover:underline">Iniciar sesión</Link>
        </p>
      )}
    </>
  );
}
