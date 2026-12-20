import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { getEmailChangeContext } from "@/lib/auth/email-change";
import { EmailChangeForm } from "./email-change-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Cambiar correo electrónico | CociHub",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ChangeEmailPage() {
  const context = await getEmailChangeContext();
  if (context.status === "disabled") redirect("/mi-cocihub/perfil");
  if (context.status === "guest") redirect("/login");
  return (
    <main className="min-h-screen bg-page text-foreground">
      <PublicHeader />
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <Link href="/mi-cocihub/perfil" className="inline-flex items-center gap-2 text-sm font-semibold hover:text-brand">
          <ArrowLeft className="size-4" aria-hidden="true" /> Volver a Mi perfil
        </Link>
        <header className="my-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand"><ShieldCheck className="size-6" aria-hidden="true" /></span>
            <div className="min-w-0">
              <h1 className="font-serif text-3xl font-bold sm:text-4xl">Cambiar correo electrónico</h1>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Protege tu cuenta confirmando las dos direcciones antes de actualizar tu acceso.</p>
            </div>
          </div>
          <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl border border-border sm:aspect-[2/1] sm:h-auto sm:w-44">
            <Image src="/cuisine-art/cocina-francesa/cocina-francesa-panoramica.webp" alt="Ilustración al óleo de cocina francesa" fill sizes="(max-width: 639px) 100vw, 176px" className="object-cover object-[55%_58%]" />
          </div>
        </header>
        {context.status === "ready" ? (
          <EmailChangeForm key={context.currentEmail + ":" + (context.pendingEmail ?? "")} currentEmail={context.currentEmail} pendingEmail={context.pendingEmail} />
        ) : (
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-serif text-xl font-bold">Cambio de correo no disponible</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {context.status === "unsupported"
                ? "Esta primera versión TEST está reservada a cuentas de correo y contraseña sin otros métodos vinculados, MFA ni permisos de administración."
                : "No hemos podido comprobar tu perfil. Vuelve a intentarlo más tarde."}
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
