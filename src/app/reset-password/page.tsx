import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { AuthEditorialShell } from "@/components/auth/auth-editorial-shell";
import { getPasswordRecoveryConfig, RECOVERY_COOKIE, RECOVERY_RESULT_COOKIE, recoveryOutcomeMessage, unpackRecoveryCookie } from "@/lib/auth/password-recovery";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Nueva contraseña",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default async function ResetPasswordPage() {
  if (!(await getPasswordRecoveryConfig())) notFound();
  const store = await cookies();
  const pending = unpackRecoveryCookie(store.get(RECOVERY_COOKIE)?.value);
  if (!pending) {
    const outcome = recoveryOutcomeMessage(store.get(RECOVERY_RESULT_COOKIE)?.value);
    if (!outcome) redirect("/forgot-password?error=invalid-or-expired");
    const success = outcome.status === "success" || outcome.status === "success-warning";
    return (
      <AuthEditorialShell artwork="artisan-bakery" title={success ? "Contraseña actualizada" : "Recuperación de contraseña"} description={success ? "Ya puedes volver a CociHub." : "Completa un nuevo intento si lo necesitas."} storyTitle="Vuelve a tu cocina." storyDescription="Recupera el acceso a tu recetario personal.">
        <div role={success ? "status" : "alert"} className={`mb-4 flex gap-3 rounded-xl border p-4 text-sm leading-6 ${outcome.status === "success" ? "border-success/30 bg-success/10" : "border-error/30 bg-error/10"}`}>
          {outcome.status === "success" ? <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" /> : <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-error" />}
          <p>{outcome.message}</p>
        </div>
        <Link href="/login" className="inline-flex w-full justify-center rounded-xl bg-brand-hover px-5 py-3.5 text-sm font-semibold text-inverse hover:opacity-90">Iniciar sesión</Link>
        {!success && <p className="mt-5 text-center text-sm"><Link href="/forgot-password" className="font-semibold text-brand-hover underline-offset-4 hover:underline">Solicitar otro enlace</Link></p>}
      </AuthEditorialShell>
    );
  }

  // Only an opaque flow identifier is serialized — never the recovery token.
  // The actual proof is checked on POST by Supabase, not by this GET.
  return (
    <AuthEditorialShell artwork="artisan-bakery" title="Elige una nueva contraseña" description="Introduce y confirma tu nueva contraseña. Validaremos el enlace cuando la guardes." storyTitle="Vuelve a tu cocina." storyDescription="Recupera el acceso a tu recetario personal." backLink={false}>
      <ResetPasswordForm flow={pending.flow} />
    </AuthEditorialShell>
  );
}
