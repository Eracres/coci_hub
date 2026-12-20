"use client";

import { useActionState } from "react";
import { Mail, LockKeyhole, ShieldCheck } from "lucide-react";
import { confirmEmailChange, requestEmailChange, type EmailChangeState } from "./actions";

const initialState: EmailChangeState = { status: "idle", message: "" };
const input = "mt-2 min-h-11 w-full rounded-xl border border-border bg-page px-3 py-3 text-foreground outline-none focus:ring-2 focus:ring-brand/50";
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-inverse transition hover:bg-brand-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

function Feedback({ state }: { state: EmailChangeState }) {
  if (!state.message) return null;
  return (
    <div role={state.status === "error" ? "alert" : "status"} className="rounded-xl border border-border bg-page-muted p-4 text-sm leading-6 text-foreground">
      {state.message}
    </div>
  );
}

export function EmailChangeForm({ currentEmail, pendingEmail }: {
  currentEmail: string;
  pendingEmail: string | null;
}) {
  const [requestState, requestAction, requesting] = useActionState(requestEmailChange, initialState);
  const [confirmState, confirmAction, confirming] = useActionState(confirmEmailChange, initialState);
  const busy = requesting || confirming;
  if (confirmState.status === "complete") {
    return <Feedback state={confirmState} />;
  }
  return (
    <div className="space-y-5">
      {pendingEmail && (
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-1 size-6 shrink-0 text-brand" aria-hidden="true" />
            <div>
              <h2 className="font-serif text-2xl font-bold">Confirma el cambio</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Hay una solicitud pendiente. Busca un código en cada buzón y verifícalos por separado, en cualquier orden.</p>
            </div>
          </div>
          <dl className="my-5 grid gap-3 rounded-xl border border-border bg-page p-4 text-sm">
            <div><dt className="text-muted-foreground">Correo actual</dt><dd className="mt-1 break-all font-semibold">{currentEmail}</dd></div>
            <div><dt className="text-muted-foreground">Nueva dirección pendiente</dt><dd className="mt-1 break-all font-semibold">{pendingEmail}</dd></div>
          </dl>
          <form action={confirmAction} className="space-y-4">
            <fieldset disabled={busy} className="space-y-4">
              <div>
                <label htmlFor="email-change-side" className="block text-sm font-semibold">¿De qué buzón es el código?</label>
                <select id="email-change-side" name="side" className={input} defaultValue="current">
                  <option value="current">Correo actual</option>
                  <option value="new">Correo nuevo</option>
                </select>
              </div>
              <div>
                <label htmlFor="email-change-token" className="block text-sm font-semibold">Código de confirmación</label>
                <input id="email-change-token" name="token" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" minLength={6} maxLength={10} required className={input} />
              </div>
              <button type="submit" disabled={busy} className={button}>{confirming ? "Verificando…" : "Verificar código"}</button>
            </fieldset>
            <Feedback state={confirmState} />
          </form>
          <p className="mt-5 text-xs leading-5 text-muted-foreground">Después de confirmar las dos direcciones, volverás al inicio de sesión para acceder con tu nueva dirección.</p>
        </section>
      )}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-3">
          <Mail className="mt-1 size-6 shrink-0 text-brand" aria-hidden="true" />
          <div>
            <h2 className="font-serif text-2xl font-bold">{pendingEmail ? "Solicitar nuevos códigos" : "Nueva dirección de correo"}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">La dirección de acceso es privada. Tus recetas, perfil e identificador de usuario no se modifican.</p>
          </div>
        </div>
        <div className="my-5 rounded-xl border border-border bg-page-muted p-4 text-sm">
          <p className="text-muted-foreground">Correo actual</p>
          <p className="mt-1 break-all font-semibold">{currentEmail}</p>
        </div>
        <form action={requestAction} className="space-y-4">
          <fieldset disabled={busy} className="space-y-4">
            <div>
              <label htmlFor="email-change-new" className="block text-sm font-semibold">Nuevo correo electrónico</label>
              <input id="email-change-new" name="newEmail" type="email" autoComplete="off" maxLength={254} defaultValue={pendingEmail ?? ""} required className={input} />
            </div>
            <div>
              <label htmlFor="email-change-repeat" className="block text-sm font-semibold">Repite el nuevo correo</label>
              <input id="email-change-repeat" name="repeatEmail" type="email" autoComplete="off" maxLength={254} required className={input} />
            </div>
            <div>
              <label htmlFor="email-change-password" className="block text-sm font-semibold">Contraseña actual</label>
              <input id="email-change-password" name="currentPassword" type="password" autoComplete="current-password" maxLength={1024} required className={input} />
              <p className="mt-2 flex items-center gap-2 text-xs leading-5 text-muted-foreground"><LockKeyhole className="size-4 shrink-0" aria-hidden="true" /> Necesitamos verificar que eres tú antes de solicitar el cambio.</p>
            </div>
            <button type="submit" disabled={busy} className={button}>{requesting ? "Solicitando…" : "Solicitar cambio de correo"}</button>
          </fieldset>
          <Feedback state={requestState} />
        </form>
        {pendingEmail && <p className="mt-4 text-xs leading-5 text-muted-foreground">Solicita otros códigos solo si no puedes utilizar los anteriores. El proveedor puede limitar los reintentos.</p>}
      </section>
    </div>
  );
}
