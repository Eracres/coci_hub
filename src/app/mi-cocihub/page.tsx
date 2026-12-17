import { PublicHeader } from "@/components/layout/public-header";
import { AutomaticProfileHeroImage } from "@/components/profile/automatic-profile-hero-image";
import { selectAutomaticProfileHero } from "@/lib/profile/automatic-profile-hero";

import {
  Archive,
  BookOpen,
  ArrowRight,
  CalendarDays,
  ChefHat,
  Clock3,
  Eye,
  FilePenLine,
  Home,
  LogOut,
  Plus,
  Send,
  UserRound,
} from "lucide-react";

import Image from "next/image";
import Link from "next/link";

import {
  redirect,
} from "next/navigation";

import {
  getProfileHeroPreset,
} from "@/config/profile-hero-presets";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  buildRecipeImageUrl,
} from "@/lib/recipes/recipe-image-delivery";

import {
  logout,
} from "./actions";


const PROFILE_HERO_IMAGES_BUCKET =
  "profile-hero-images";


type RecipeStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "archived";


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


type DashboardRecipe = {
  id:
    string;

  title:
    string;

  slug:
    string;

  status:
    RecipeStatus;

  image_path:
    string | null;

  image_alt:
    string | null;

  updated_at:
    string | null;

  submitted_at:
    string | null;

  published_at:
    string | null;
};


const recipeStatusConfig = {
  draft: {
    label:
      "Borrador",

    icon:
      FilePenLine,

    badgeClassName:
      "border-brand/15 bg-brand/10 text-brand",

    iconClassName:
      "text-brand",
  },

  pending_review: {
    label:
      "En revisión",

    icon:
      Clock3,

    badgeClassName:
      "border-accent/30 bg-accent/15 text-warning",

    iconClassName:
      "text-warning",
  },

  published: {
    label:
      "Publicada",

    icon:
      Send,

    badgeClassName:
      "border-secondary/25 bg-secondary/15 text-secondary-hover",

    iconClassName:
      "text-secondary-hover",
  },

  archived: {
    label:
      "Archivada",

    icon:
      Archive,

    badgeClassName:
      "border-border bg-page-muted text-muted-foreground",

    iconClassName:
      "text-muted-foreground",
  },
} satisfies Record<
  RecipeStatus,
  {
    label:
      string;

    icon:
      typeof FilePenLine;

    badgeClassName:
      string;

    iconClassName:
      string;
  }
>;


function normalizeExternalUrl(
  value:
    string | null | undefined,
) {
  if (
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


function getMetadataAvatar(
  claims:
    unknown,
) {
  if (
    !claims ||
    typeof claims !==
      "object"
  ) {
    return null;
  }


  const claimsRecord =
    claims as
      Record<
        string,
        unknown
      >;


  const metadata =
    claimsRecord
      .user_metadata;


  if (
    !metadata ||
    typeof metadata !==
      "object"
  ) {
    return null;
  }


  const metadataRecord =
    metadata as
      Record<
        string,
        unknown
      >;


  const avatarUrl =
    typeof metadataRecord
      .avatar_url ===
      "string"
      ? metadataRecord
          .avatar_url
      : null;


  const picture =
    typeof metadataRecord
      .picture ===
      "string"
      ? metadataRecord
          .picture
      : null;


  return (
    normalizeExternalUrl(
      avatarUrl,
    ) ??
    normalizeExternalUrl(
      picture,
    )
  );
}


function formatDate(
  value:
    string | null,
) {
  if (
    !value
  ) {
    return "Sin fecha";
  }


  return new Intl.DateTimeFormat(
    "es-ES",
    {
      day:
        "numeric",

      month:
        "short",

      year:
        "numeric",
    },
  ).format(
    new Date(
      value,
    ),
  );
}


function getRecipeDateLabel(
  recipe:
    DashboardRecipe,
) {
  if (
    recipe.status ===
    "published"
  ) {
    return {
      label:
        "Publicada",

      date:
        recipe.published_at ??
        recipe.updated_at,
    };
  }


  if (
    recipe.status ===
    "pending_review"
  ) {
    return {
      label:
        "Enviada",

      date:
        recipe.submitted_at ??
        recipe.updated_at,
    };
  }


  return {
    label:
      "Actualizada",

    date:
      recipe.updated_at,
  };
}


function getRecipeHref(
  recipe:
    DashboardRecipe,
) {
  if (
    recipe.status ===
    "published"
  ) {
    return `/recipes/${recipe.slug}`;
  }


  if (
    recipe.status ===
    "draft"
  ) {
    return `/mi-cocihub/recetas/${recipe.id}/editar`;
  }


  return `/mi-cocihub/recetas?status=${recipe.status}`;
}


function getRecipeActionLabel(
  status:
    RecipeStatus,
) {
  switch (
    status
  ) {
    case "draft":
      return "Continuar editando";

    case "published":
      return "Ver receta";

    case "pending_review":
      return "Ver estado";

    case "archived":
      return "Ver archivadas";
  }
}


export default async function MiCociHubPage() {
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
      profileData,

    error:
      profileError,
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
    profileError ||
    !profileData
  ) {
    redirect(
      "/login?error=profile-missing",
    );
  }


  const profile =
    profileData as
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

  const storedAvatar =
    profile
      .avatar_url
      ?.trim() ||
    null;


  let profileAvatarUrl:
    string | null =
      null;


  if (
    storedAvatar
  ) {
    const externalAvatar =
      normalizeExternalUrl(
        storedAvatar,
      );


    if (
      externalAvatar
    ) {
      profileAvatarUrl =
        externalAvatar;

    } else {
      profileAvatarUrl =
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


  const avatarUrl =
    profileAvatarUrl ??
    getMetadataAvatar(
      claims,
    );


  // =======================================================
  // OWN RECIPES
  // =======================================================

  const {
    data:
      recipes,

    error:
      recipesError,
  } =
    await supabase
      .rpc(
        "get_my_dashboard_recipes",
      )
      .order(
        "updated_at",
        {
          ascending:
            false,
        },
      );


  if (
    recipesError
  ) {
    throw new Error(
      "No se pudieron cargar tus recetas.",
    );
  }


  const recipeList =
    (
      recipes ??
      []
    ) as DashboardRecipe[];


  const draftCount =
    recipeList.filter(
      (
        recipe,
      ) =>
        recipe.status ===
        "draft",
    ).length;


  const pendingCount =
    recipeList.filter(
      (
        recipe,
      ) =>
        recipe.status ===
        "pending_review",
    ).length;


  const publishedCount =
    recipeList.filter(
      (
        recipe,
      ) =>
        recipe.status ===
        "published",
    ).length;


  const archivedCount =
    recipeList.filter(
      (
        recipe,
      ) =>
        recipe.status ===
        "archived",
    ).length;


  const displayName =
    profile
      .display_name
      ?.trim() ||
    profile.username;


  const totalRecipes =
    recipeList.length;


  // =======================================================
  // RECIPE IMAGES
  // =======================================================

  const recentRecipes =
    recipeList
      .slice(
        0,
        3,
      )
      .map(
        (
          recipe,
        ) => ({
          ...recipe,

          imageUrl:
            buildRecipeImageUrl(
              recipe.image_path,
            ),
        }),
      );


  // =======================================================
  // DASHBOARD HERO
  // =======================================================
  //
  // Fallback behaviour:
  //
  //   null / null
  //      -> session-ranked available recipe photos, then an oil preset
  //
  // Explicit behaviour:
  //
  //   preset
  //      -> CociHub preset
  //
  //   recipe
  //      -> selected own recipe
  //
  //   custom
  //      -> private signed Storage URL
  //
  // If an explicit selection becomes invalid, the dashboard
  // safely falls back to automatic mode.
  // =======================================================

  const automaticHero = selectAutomaticProfileHero(
    userId,
    claims?.session_id,
    recipeList.map((recipe) => ({
      imageUrl: buildRecipeImageUrl(recipe.image_path),
    })),
  );

  let useAutomaticHero = true;
  let heroImageUrl: string | null = null;
  let heroPresetBackground: string | null = null;


  if (
    profile
      .dashboard_hero_type ===
      "preset"
  ) {
    const preset =
      getProfileHeroPreset(
        profile
          .dashboard_hero_value,
      );


    if (
      preset
    ) {
      useAutomaticHero = false;
      heroPresetBackground =
        preset
          .placeholderBackground;


      heroImageUrl =
        null;
    }
  }


  if (
    profile
      .dashboard_hero_type ===
      "recipe" &&
    profile
      .dashboard_hero_value
  ) {
    const selectedRecipe =
      recipeList.find(
        (
          recipe,
        ) =>
          recipe.id ===
            profile
              .dashboard_hero_value &&
          Boolean(buildRecipeImageUrl(recipe.image_path)),
      );


    if (
      selectedRecipe
    ) {
      useAutomaticHero = false;
      heroImageUrl =
        buildRecipeImageUrl(
          selectedRecipe
            .image_path,
        );


      heroPresetBackground =
        null;
    }
  }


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
          "DASHBOARD HERO SIGNED URL ERROR:",
          signedHeroError,
        );

      } else if (signedHeroData?.signedUrl) {
        useAutomaticHero = false;
        heroImageUrl =
          signedHeroData
            .signedUrl;

        heroPresetBackground =
          null;
      }
    }
  }


  // =======================================================
  // RENDER
  // =======================================================

  const nameParts = displayName.trim().split(/\s+/).filter(Boolean);
  const initials = (
    nameParts.length > 1
      ? nameParts[0].slice(0, 1) + nameParts[1].slice(0, 1)
      : (nameParts[0] ?? profile.username).slice(0, 2)
  ).toLocaleUpperCase("es-ES");

  const statusTiles = [
    {
      status: "draft",
      label: "Borradores",
      ariaLabel: "Ver recetas en borrador",
      count: draftCount,
      icon: FilePenLine,
      tone: "bg-brand/10 text-brand",
      arrow: "text-brand",
      hover: "hover:border-brand/40",
    },
    {
      status: "pending_review",
      label: "En revisión",
      ariaLabel: "Ver recetas en revisión",
      count: pendingCount,
      icon: Clock3,
      tone: "bg-accent/15 text-warning",
      arrow: "text-warning",
      hover: "hover:border-accent/60",
    },
    {
      status: "published",
      label: "Publicadas",
      ariaLabel: "Ver recetas publicadas",
      count: publishedCount,
      icon: Send,
      tone: "bg-secondary/15 text-secondary-hover",
      arrow: "text-secondary-hover",
      hover: "hover:border-secondary/50",
    },
    {
      status: "archived",
      label: "Archivadas",
      ariaLabel: "Ver recetas archivadas",
      count: archivedCount,
      icon: Archive,
      tone: "bg-page-muted text-muted-foreground",
      arrow: "text-muted-foreground",
      hover: "hover:border-border-strong",
    },
  ] as const;

  const quickLinks = [
    {
      href: "/mi-cocihub/recetas/nueva",
      title: "Crear una receta",
      description: "Empieza un nuevo borrador",
      icon: Plus,
      tone: "bg-brand/10 text-brand",
    },
    {
      href: "/mi-cocihub/recetas",
      title: "Mis recetas",
      description: "Gestiona tu recetario",
      icon: BookOpen,
      tone: "bg-secondary/15 text-secondary-hover",
    },
    {
      href: "/mi-cocihub/perfil",
      title: "Mi perfil",
      description: "Personaliza tu espacio",
      icon: UserRound,
      tone: "bg-accent/15 text-warning",
    },
  ] as const;

  return (
    <main className="min-h-screen bg-page text-foreground">
      <PublicHeader />

      <div className="mx-auto w-full max-w-[1680px] px-4 pb-12 pt-6 sm:px-6 lg:px-10 2xl:px-16">
        <div className="mb-4 flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Home className="size-4 text-brand" aria-hidden="true" />
          <span>Mi CociHub</span>
        </div>

        <section
          aria-labelledby="dashboard-welcome"
          className="relative isolate overflow-hidden rounded-[1.65rem] border border-border bg-surface shadow-sm min-[681px]:flex min-[681px]:min-h-[286px] min-[681px]:items-center 2xl:min-h-[320px]"
        >
          {/* Decorative image only. R2 selection and all manual modes are unchanged. */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-48 overflow-hidden min-[681px]:inset-y-0 min-[681px]:left-[44%] min-[681px]:right-0 min-[681px]:h-auto"
            aria-hidden="true"
          >
            <div className="absolute inset-0">
              {useAutomaticHero ? (
                <AutomaticProfileHeroImage
                  {...automaticHero}
                  sizes="(max-width: 680px) 100vw, 56vw"
                />
              ) : heroPresetBackground ? (
                <div
                  className="absolute inset-0"
                  aria-hidden="true"
                  style={{ background: heroPresetBackground }}
                />
              ) : heroImageUrl ? (
                <Image
                  src={heroImageUrl}
                  unoptimized
                  alt=""
                  fill
                  sizes="(max-width: 680px) 100vw, 56vw"
                  className="object-cover"
                  aria-hidden="true"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-page-muted via-accent/10 to-secondary/10">
                  <ChefHat
                    className="absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 text-brand/10"
                    aria-hidden="true"
                  />
                </div>
              )}
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/25 to-transparent min-[681px]:bg-gradient-to-r min-[681px]:from-surface min-[681px]:via-surface/85 min-[681px]:to-transparent min-[681px]:via-[50%] min-[681px]:to-[90%] min-[1024px]:via-[34%] min-[1024px]:to-[65%] min-[1280px]:via-[25%] min-[1280px]:to-[48%]" />
          </div>

          <div className="relative z-10 w-full px-5 pb-6 pt-36 min-[681px]:flex min-[681px]:w-[74%] min-[681px]:items-start min-[681px]:gap-5 min-[681px]:px-7 min-[681px]:py-8 lg:w-[64%] lg:gap-6 lg:px-10 xl:w-[60%] xl:px-12">
            <div className="mb-3 flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-page-muted font-serif text-2xl font-bold text-brand ring-[5px] ring-surface min-[681px]:mb-0 min-[681px]:mt-2 min-[681px]:size-[88px] min-[681px]:text-3xl lg:size-[92px]">
              {avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={avatarUrl}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <span aria-hidden="true">{initials}</span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h1
                id="dashboard-welcome"
                className="break-words font-serif text-[2rem] font-bold leading-tight tracking-tight sm:text-[2.4rem] lg:text-[3rem] xl:text-[3.25rem]"
              >
                Hola, {displayName}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="min-w-0 break-all text-base font-medium text-muted-foreground">
                  @{profile.username}
                </span>
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">
                  <ChefHat className="size-3.5 shrink-0" aria-hidden="true" />
                  {profile.role === "admin"
                    ? "Administrador"
                    : "Cocinero de la comunidad"}
                </span>
              </div>

              <p className="mt-4 max-w-[430px] text-sm leading-7 text-muted-foreground sm:text-base">
                Tu espacio para crear, organizar y compartir todas las recetas de tu cocina.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  href="/mi-cocihub/recetas/nueva"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-3.5 py-2.5 text-sm font-semibold text-inverse shadow-sm transition hover:bg-brand-hover sm:px-4"
                >
                  <Plus className="size-4 shrink-0" aria-hidden="true" />
                  Nueva receta
                </Link>
                <Link
                  href="/mi-cocihub/perfil"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-semibold transition hover:border-brand/40 hover:bg-page-muted sm:px-4"
                >
                  <UserRound className="size-4 shrink-0" aria-hidden="true" />
                  Editar perfil
                </Link>
              </div>

              {/* Keep the existing session action as a secondary control. */}
              <form action={logout} className="mt-2">
                <button
                  type="submit"
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg px-1 text-sm font-medium text-muted-foreground transition hover:text-brand"
                >
                  <LogOut className="size-4 shrink-0" aria-hidden="true" />
                  Cerrar sesión
                </button>
              </form>
            </div>
          </div>
        </section>

        <section aria-labelledby="dashboard-status" className="mt-8">
          <div className="mb-4">
            <h2 id="dashboard-status" className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
              Estado de tu recetario
            </h2>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">
              Consulta y gestiona tus recetas según su estado.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
            {statusTiles.map(({ status, label, ariaLabel, count, icon: Icon, tone, arrow, hover }) => (
              <Link
                key={status}
                href={`/mi-cocihub/recetas?status=${status}`}
                aria-label={`${ariaLabel}: ${count}`}
                className={`group flex min-w-0 items-center gap-2 rounded-2xl border border-border bg-surface p-3 shadow-sm transition motion-safe:hover:-translate-y-0.5 sm:gap-3 sm:p-4 xl:gap-4 xl:p-5 ${hover}`}
              >
                <span className={`hidden size-9 shrink-0 items-center justify-center rounded-xl min-[355px]:flex sm:size-12 ${tone}`}>
                  <Icon className="size-5 sm:size-6" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-[1.65rem] font-bold leading-none tabular-nums sm:text-3xl">
                    {count}
                  </span>
                  <span className="mt-1.5 block break-words text-xs font-semibold sm:text-sm">
                    {label}
                  </span>
                </span>
                <ArrowRight
                  className={`hidden size-4 shrink-0 transition motion-safe:group-hover:translate-x-1 sm:block ${arrow}`}
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="dashboard-recent" className="mt-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="dashboard-recent" className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
                Tus recetas más recientes
              </h2>
              <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                Continúa donde lo dejaste.
              </p>
            </div>
            <Link
              href="/mi-cocihub/recetas"
              className="inline-flex items-center gap-2 py-1 text-sm font-semibold text-brand transition hover:underline"
            >
              Ver todas mis recetas
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          {recentRecipes.length > 0 ? (
            <div className="grid gap-3 min-[681px]:grid-cols-3 lg:gap-4">
              {recentRecipes.map((recipe) => {
                const config = recipeStatusConfig[recipe.status];
                const StatusIcon = config.icon;
                const dateInfo = getRecipeDateLabel(recipe);
                const href = getRecipeHref(recipe);
                const actionLabel = getRecipeActionLabel(recipe.status);

                return (
                  <article
                    key={recipe.id}
                    className="group min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition hover:border-brand/30 hover:shadow-md"
                  >
                    <Link
                      href={href}
                      aria-label={`${actionLabel}: ${recipe.title}`}
                      className="grid h-full min-h-[151px] grid-cols-[34%_minmax(0,1fr)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand min-[681px]:flex min-[681px]:flex-col"
                    >
                      <div className="relative min-h-[151px] overflow-hidden bg-page-muted min-[681px]:h-[clamp(126px,12vw,190px)] min-[681px]:min-h-0">
                        {recipe.imageUrl ? (
                          <Image
                            unoptimized
                            src={recipe.imageUrl}
                            alt={recipe.image_alt ?? recipe.title}
                            fill
                            sizes="(max-width: 680px) 34vw, (max-width: 1680px) 33vw, 520px"
                            className="object-cover transition duration-300 motion-safe:group-hover:scale-105"
                          />
                        ) : (
                          <div className="absolute inset-0 grid place-items-center">
                            <ChefHat className="size-10 text-muted-foreground/65 sm:size-12" aria-hidden="true" />
                          </div>
                        )}
                        <span className="absolute left-1.5 top-2 max-w-[calc(100%_-_0.75rem)] rounded-full bg-surface shadow-sm min-[681px]:left-3 min-[681px]:top-3">
                          <span className={`inline-flex max-w-full items-center gap-1 rounded-full border px-1.5 py-1 text-[10px] font-semibold sm:gap-1.5 sm:px-2.5 sm:text-xs ${config.badgeClassName}`}>
                            <StatusIcon
                              className={`size-3 shrink-0 sm:size-3.5 ${config.iconClassName}`}
                              aria-hidden="true"
                            />
                            <span className="min-w-0 break-words">{config.label}</span>
                          </span>
                        </span>
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-2 p-3 sm:p-4 lg:p-5">
                        <h3 className="line-clamp-2 break-words font-serif text-lg font-bold leading-tight transition group-hover:text-brand lg:text-xl">
                          {recipe.title}
                        </h3>
                        <span className="mt-auto flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                          <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
                          <span className="min-w-0 break-words">
                            {dateInfo.date ? `${dateInfo.label} el ${formatDate(dateInfo.date)}` : formatDate(null)}
                          </span>
                        </span>
                        <span className="mt-1 flex items-center justify-between gap-1.5 border-t border-border pt-3 text-xs font-semibold text-brand sm:text-sm">
                          <span className="min-w-0 break-words">{actionLabel}</span>
                          {recipe.status === "published" ? (
                            <Eye className="size-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <ArrowRight className="size-4 shrink-0 transition motion-safe:group-hover:translate-x-1" aria-hidden="true" />
                          )}
                        </span>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-9 text-center">
              <ChefHat className="mx-auto size-9 text-brand" aria-hidden="true" />
              <p className="mt-3 font-serif text-xl font-bold">
                Tu recetario todavía está vacío
              </p>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                Empieza creando tu primera receta y conviértela en parte de la comunidad CociHub.
              </p>
              <Link
                href="/mi-cocihub/recetas/nueva"
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-inverse transition hover:bg-brand-hover"
              >
                <Plus className="size-4" aria-hidden="true" />
                Crear mi primera receta
              </Link>
            </div>
          )}
        </section>

        <section aria-labelledby="dashboard-quick" className="mt-8">
          <h2 id="dashboard-quick" className="mb-4 font-serif text-2xl font-bold tracking-tight sm:text-3xl">
            Accesos rápidos
          </h2>
          <div className="grid gap-3 min-[681px]:grid-cols-3 lg:gap-4">
            {quickLinks.map(({ href, title, description, icon: Icon, tone }) => (
              <Link
                key={href}
                href={href}
                className="group flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition hover:border-brand/40 lg:p-5"
              >
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl sm:size-12 ${tone}`}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-semibold sm:text-base">{title}</span>
                  <span className="mt-1 block break-words text-xs leading-5 text-muted-foreground sm:text-sm">
                    {description}
                  </span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition motion-safe:group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        {totalRecipes > 0 ? (
          <p className="sr-only">
            Tienes {totalRecipes} {totalRecipes === 1 ? "receta" : "recetas"} en CociHub.
          </p>
        ) : null}
      </div>
    </main>
  );
}
