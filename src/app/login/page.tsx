import { AlertCircle } from "lucide-react";
import { AuthEditorialShell } from "@/components/auth/auth-editorial-shell";
import { LoginForm } from "./login-form";
import { getPasswordRecoveryConfig } from "@/lib/auth/password-recovery";

type LoginPageProps = {
  searchParams: Promise<{ error?: string | string[] }>;
};

function loginErrorMessage(error: string | string[] | undefined) {
  switch (error) {
    case "oauth-callback":
    case "oauth-failed":
    case "oauth-session":
      return "No hemos podido iniciar el acceso con Google. Inténtalo de nuevo.";
    case "session-required":
      return "Inicia sesión para continuar.";
    case "profile-missing":
      return "No hemos podido acceder a tu perfil. Inténtalo de nuevo.";
    default:
      return null;
  }
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;
  const message = loginErrorMessage(error);
  const recoveryEnabled = Boolean(await getPasswordRecoveryConfig());

  return (
    <AuthEditorialShell
      title="Bienvenido de nuevo"
      description="Accede a tu cuenta y continúa donde lo dejaste."
      storyTitle="Tu cocina. Tu recetario."
      storyDescription="Guarda tus platos favoritos, comparte lo que cocinas y forma parte de una comunidad que disfruta de la buena mesa."
    >
      {message && (
        <div role="alert" className="mb-4 flex gap-3 rounded-xl border border-error/30 bg-error/10 p-4 text-sm text-foreground">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-error" />
          <p>{message}</p>
        </div>
      )}
      <LoginForm recoveryEnabled={recoveryEnabled} />
    </AuthEditorialShell>
  );
}
