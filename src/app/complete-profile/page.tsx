import { AuthEditorialShell } from "@/components/auth/auth-editorial-shell";

import {
  redirect,
} from "next/navigation";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  CompleteProfileForm,
} from "./complete-profile-form";


export default async function CompleteProfilePage() {
  const supabase =
    await createClient();


  // =======================================================
  // AUTHENTICATED USER
  // =======================================================

  const {
    data:
      claimsData,

    error:
      claimsError,
  } =
    await supabase
      .auth
      .getClaims();


  const userId =
    claimsData
      ?.claims
      ?.sub;


  if (
    claimsError ||
    !userId
  ) {
    redirect(
      "/login?error=session-required",
    );
  }


  // =======================================================
  // PROFILE
  // =======================================================

  const {
    data:
      profile,

    error:
      profileError,
  } =
    await supabase
      .from(
        "profiles",
      )
      .select(
        "display_name, username, avatar_url",
      )
      .eq(
        "id",
        userId,
      )
      .single();


  if (
    profileError ||
    !profile
  ) {
    redirect(
      "/login?error=profile-missing",
    );
  }


  // =======================================================
  // PROFILE ALREADY COMPLETE
  // =======================================================

  if (
    profile.username
  ) {
    redirect(
      "/",
    );
  }


  return (
    <AuthEditorialShell
      artwork="mexican-kitchen"
      title="Completa tu perfil"
      description="Tu cuenta de Google ya está conectada. Elige el nombre de usuario que te identificará en CociHub."
      storyTitle="Hazlo tuyo."
      storyDescription="Tu nombre de usuario identificará las recetas que compartas con la comunidad."
      backLink={false}
    >
      <div className="mb-5 rounded-2xl border border-border bg-page-muted p-4">
        <p className="text-xs font-semibold text-muted-foreground">Tu perfil</p>
        <p className="mt-1 break-words font-semibold">{profile.display_name ?? "Usuario CociHub"}</p>
        <p className="mt-1 text-sm text-muted-foreground">Cuenta conectada correctamente con Google.</p>
      </div>
      <CompleteProfileForm />
    </AuthEditorialShell>
  );
}
