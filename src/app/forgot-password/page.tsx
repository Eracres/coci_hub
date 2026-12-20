import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { AuthEditorialShell } from "@/components/auth/auth-editorial-shell";
import { getPasswordRecoveryConfig } from "@/lib/auth/password-recovery";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  if (!(await getPasswordRecoveryConfig())) notFound();
  const { error } = await searchParams;

  return (
    <AuthEditorialShell artwork="traditional-stove" title="Recupera tu contraseña" description="Introduce el correo de tu cuenta para solicitar un enlace de recuperación." storyTitle="Vuelve a tu cocina." storyDescription="Recupera el acceso a tu recetario personal.">
      {error === "invalid-or-expired" && (
        <div role="alert" className="mb-4 flex gap-3 rounded-xl border border-error/30 bg-error/10 p-4 text-sm">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-error" />
          <p>El enlace no es válido, ha caducado o ya se ha utilizado. Solicita uno nuevo.</p>
        </div>
      )}
      <ForgotPasswordForm />
    </AuthEditorialShell>
  );
}
