import { PublicHeader } from "@/components/layout/public-header";
import { getEmailChangeTestConfig } from "@/lib/auth/email-change";
import { selectAutomaticProfileHero } from "@/lib/profile/automatic-profile-hero";

import {
  ArrowLeft,
  ChefHat,
  UserRound,
} from "lucide-react";

import Link from "next/link";

import {
  redirect,
} from "next/navigation";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  buildRecipeImageUrl,
} from "@/lib/recipes/recipe-image-delivery";

import {
  AvatarForm,
} from "./avatar-form";

import {
  DashboardHeroForm,
} from "./dashboard-hero-form";

import {
  ProfileForm,
} from "./profile-form";


const PROFILE_HERO_IMAGES_BUCKET =
  "profile-hero-images";


type DashboardHeroType =
  | "preset"
  | "recipe"
  | "custom"
  | null;


type ProfileRow = {
  display_name:
    string | null;

  username:
    string | null;

  role:
    string | null;

  avatar_url:
    string | null;

  dashboard_hero_type:
    DashboardHeroType;

  dashboard_hero_value:
    string | null;
};


type HeroRecipeRow = {
  id:
    string;

  title:
    string;

  image_path:
    string | null;

  updated_at:
    string | null;
};


function normalizeExternalUrl(
  value:
    unknown,
) {
  if (
    typeof value !==
      "string" ||
    !value
  ) {
    return null;
  }


  try {
    const url =
      new URL(
        value,
      );


    if (
      url.protocol !==
        "https:" &&
      url.protocol !==
        "http:"
    ) {
      return null;
    }


    return value;

  } catch {
    return null;
  }
}


function getGoogleAvatar(
  claims:
    Record<
      string,
      unknown
    >,
) {
  const metadata =
    claims.user_metadata;


  if (
    !metadata ||
    typeof metadata !==
      "object"
  ) {
    return null;
  }


  const values =
    metadata as
      Record<
        string,
        unknown
      >;


  return (
    normalizeExternalUrl(
      values.avatar_url,
    ) ??
    normalizeExternalUrl(
      values.picture,
    )
  );
}


export default async function MyProfilePage() {
  const supabase =
    await createClient();


  // =======================================================
  // AUTHENTICATION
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


  const claims =
    claimsData
      ?.claims as
      Record<
        string,
        unknown
      > |
      undefined;


  const userId =
    typeof claims
      ?.sub ===
      "string"
      ? claims.sub
      : null;


  if (
    claimsError ||
    !userId ||
    !claims
  ) {
    redirect(
      "/login?error=session-required",
    );
  }


  // =======================================================
  // PROFILE
  // =======================================================

  const {
    data,
    error,
  } =
    await supabase
      .from(
        "profiles",
      )
      .select(`
        display_name,
        username,
        role,
        avatar_url,
        dashboard_hero_type,
        dashboard_hero_value
      `)
      .eq(
        "id",
        userId,
      )
      .single();


  if (
    error ||
    !data
  ) {
    throw new Error(
      "No se pudo cargar el perfil.",
    );
  }


  const profile =
    data as
      ProfileRow;


  if (
    !profile.username
  ) {
    redirect(
      "/complete-profile",
    );
  }


  // =======================================================
  // AVATAR
  // =======================================================

  const googleAvatarUrl =
    getGoogleAvatar(
      claims,
    );


  const storedAvatar =
    profile
      .avatar_url
      ?.trim() ||
    null;


  let customAvatarUrl:
    string | null =
      null;


  if (
    storedAvatar
  ) {
    const externalUrl =
      normalizeExternalUrl(
        storedAvatar,
      );


    if (
      externalUrl
    ) {
      customAvatarUrl =
        externalUrl;

    } else {
      customAvatarUrl =
        supabase
          .storage
          .from(
            "profile-avatars",
          )
          .getPublicUrl(
            storedAvatar,
          )
          .data
          .publicUrl;
    }
  }


  const displayedAvatarUrl =
    customAvatarUrl ??
    googleAvatarUrl;


  // =======================================================
  // DISPLAY DATA
  // =======================================================

  const displayName =
    profile
      .display_name
      ?.trim() ||
    profile
      .username
      ?.trim() ||
    "Usuario";


  const email =
    typeof claims.email ===
      "string"
      ? claims.email
      : null;


  const roleLabel =
    profile.role ===
    "admin"
      ? "Administrador"
      : "Cocinero de la comunidad";


  // =======================================================
  // CUSTOM DASHBOARD HERO
  // =======================================================

  let initialCustomHeroUrl:
    string | null =
      null;


  if (
    profile
      .dashboard_hero_type ===
      "custom" &&
    profile
      .dashboard_hero_value
  ) {
    const customHeroPath =
      profile
        .dashboard_hero_value;


    if (
      customHeroPath.startsWith(
        `${userId}/hero-`,
      ) &&
      customHeroPath.endsWith(
        ".webp",
      )
    ) {
      const {
        data:
          signedHeroData,

        error:
          signedHeroError,
      } =
        await supabase
          .storage
          .from(
            PROFILE_HERO_IMAGES_BUCKET,
          )
          .createSignedUrl(
            customHeroPath,
            60 *
            60,
          );


      if (
        signedHeroError
      ) {
        console.error(
          "PROFILE HERO SIGNED URL ERROR:",
          signedHeroError,
        );

      } else {
        initialCustomHeroUrl =
          signedHeroData
            .signedUrl;
      }
    }
  }


  // =======================================================
  // HERO RECIPE OPTIONS
  // =======================================================

  const {
    data:
      heroRecipesData,

    error:
      heroRecipesError,
  } =
    await supabase
      .from(
        "recipes",
      )
      .select(
        "id, title, image_path, updated_at",
      )
      .eq(
        "author_id",
        userId,
      )
      .not(
        "image_path",
        "is",
        null,
      )
      .order(
        "updated_at",
        {
          ascending:
            false,
        },
      );


  if (
    heroRecipesError
  ) {
    throw new Error(
      "No se pudieron cargar las imágenes de tus recetas.",
    );
  }


  const heroRecipeRows =
    (
      heroRecipesData ??
      []
    ) as HeroRecipeRow[];


  const heroRecipeOptions =
    heroRecipeRows.flatMap((recipe) => {

      const imageUrl =
        buildRecipeImageUrl(
          recipe.image_path,
        );

      if (!imageUrl) {

        return [];

      }

      return [
        {
          id: recipe.id,
          title: recipe.title,
          imageUrl,
        },
      ];

    });


  const automaticHero = selectAutomaticProfileHero(
    userId,
    claims.session_id,
    heroRecipeOptions,
  );


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <main className="min-h-screen bg-page text-foreground">
      {/* ===================================================
          PERSONAL NAVIGATION
      =================================================== */}

      <PublicHeader />


      {/* ===================================================
          CONTENT
      =================================================== */}

      <div className="mx-auto w-full max-w-[1680px] px-4 py-7 sm:px-6 lg:px-10 2xl:px-16">
        {/* ===============================================
            BACK LINK
        =============================================== */}

        <Link
          href="/mi-cocihub"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-brand"
        >
          <ArrowLeft
            className="size-4"
            aria-hidden="true"
          />

          Volver a Mi CociHub
        </Link>


        {/* ===============================================
            PAGE TITLE
        =============================================== */}

        <header className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-serif text-4xl font-bold tracking-tight sm:text-5xl">
              Mi perfil
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
              Personaliza cómo te verá la comunidad y el ambiente de tu espacio personal.
            </p>
          </div>
          <nav aria-label="Apartados del perfil" className="flex flex-wrap gap-2">
            <a href="#identidad" className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold transition hover:border-brand/50 hover:text-brand">
              Identidad
            </a>
            <a href="#cabecera" className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold transition hover:border-brand/50 hover:text-brand">
              Imagen de Mi CociHub
            </a>
          </nav>
        </header>


        {/* ===============================================
            IDENTITY PREVIEW
        =============================================== */}

        <section className="relative mt-7 overflow-hidden rounded-[2rem] border border-border bg-surface shadow-sm">
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <div className="absolute -right-20 -top-24 size-64 rounded-full bg-accent/[0.08] blur-3xl" />

            <div className="absolute bottom-[-100px] left-[35%] size-56 rounded-full bg-secondary/[0.08] blur-3xl" />

            <ChefHat className="absolute right-12 top-1/2 hidden size-44 -translate-y-1/2 text-brand/[0.025] lg:block" />
          </div>


          <div className="relative flex flex-col items-center gap-6 px-6 py-8 text-center sm:px-8 md:flex-row md:text-left lg:px-10 lg:py-9">
            <div className="flex size-32 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-surface bg-page-muted shadow-md sm:size-36">
              {displayedAvatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={
                    displayedAvatarUrl
                  }
                  alt={`Avatar de ${displayName}`}
                  className="size-full object-cover"
                />
              ) : (
                <UserRound
                  className="size-14 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </div>


            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
                Tu identidad en CociHub
              </p>


              <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
                Hola, {
                  displayName
                }
              </h2>


              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                <span className="text-base font-semibold text-muted-foreground">
                  @
                  {
                    profile.username
                  }
                </span>


                <span className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand">
                  <ChefHat
                    className="size-3.5"
                    aria-hidden="true"
                  />

                  {
                    roleLabel
                  }
                </span>
              </div>


              <p className="mt-4 max-w-xl font-serif text-base italic leading-7 text-muted-foreground">
                Así te verá la comunidad
                dentro de CociHub.
              </p>
            </div>


            <div className="hidden shrink-0 rounded-2xl border border-border bg-page/70 px-5 py-4 text-right backdrop-blur-sm xl:block">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                Perfil público
              </p>

              <p className="mt-1 text-sm font-semibold">
                Tu identidad está lista
              </p>

              <p className="mt-1 max-w-[220px] text-xs leading-5 text-muted-foreground">
                Edita tu fotografía,
                nombre o usuario desde
                los apartados inferiores.
              </p>
            </div>
          </div>
        </section>


        {/* ===============================================
            PROFILE EDITING
        =============================================== */}

        <section id="identidad" className="mt-8 scroll-mt-24" aria-labelledby="profile-identity-title">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <UserRound className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="profile-identity-title" className="font-serif text-3xl font-bold">Tu identidad</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Tu fotografía y los datos públicos que te identifican.
              </p>
            </div>
          </div>

          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <AvatarForm
              displayName={
                displayName
              }
              initialAvatarUrl={
                displayedAvatarUrl
              }
              fallbackAvatarUrl={
                googleAvatarUrl
              }
              initialHasCustomAvatar={
                Boolean(
                  storedAvatar,
                )
              }
            />


            <ProfileForm
              initialDisplayName={
                profile
                  .display_name ??
                ""
              }
              initialUsername={
                profile
                  .username ??
                ""
              }
              email={
                email
              }
              emailChangeEnabled={profile.role === "user" && Boolean(await getEmailChangeTestConfig())}
            />
          </div>
        </section>


        {/* ===============================================
            DASHBOARD HERO PERSONALIZATION
        =============================================== */}

        <DashboardHeroForm
          displayName={
            displayName
          }
          username={
            profile.username
          }
          roleLabel={
            roleLabel
          }
          avatarUrl={
            displayedAvatarUrl
          }
          initialHeroType={
            profile
              .dashboard_hero_type
          }
          initialHeroValue={
            profile
              .dashboard_hero_value
          }
          initialCustomHeroUrl={
            initialCustomHeroUrl
          }
          recipes={
            heroRecipeOptions
          }
          automaticHero={automaticHero}
        />
      </div>
    </main>
  );
}
