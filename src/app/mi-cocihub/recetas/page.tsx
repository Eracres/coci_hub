import { PublicHeader } from "@/components/layout/public-header";

import {
  AlertCircle,
  Archive,
  ArrowLeft,
  CalendarDays,
  ChefHat,
  Clock3,
  Eye,
  FilePenLine,
  Plus,
  Send,
} from "lucide-react";

import Image from "next/image";
import { MyRecipesCollection } from "./my-recipes-collection";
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
  reopenPublishedRecipeForEditing,
} from "./reopen-recipe-actions";


type RecipeStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "archived";


type PageProps = {
  searchParams?:
    Promise<{
      status?:
        string;

      error?:
        string;
    }>;
};


type ProfileRow = {
  display_name:
    string | null;

  username:
    string | null;

  role:
    string | null;

  avatar_url:
    string | null;
};


type MyRecipeRow = {
  id:
    string;

  title:
    string;

  slug:
    string;

  status:
    RecipeStatus;

  short_description:
    string | null;

  image_path:
    string | null;

  image_alt:
    string | null;

  created_at:
    string | null;

  updated_at:
    string | null;

  submitted_at:
    string | null;

  published_at:
    string | null;

  review_notes:
    string | null;
};


const statusConfig = {
  draft: {
    label:
      "Borrador",

    pluralLabel:
      "Borradores",

    description:
      "Recetas que todavía estás preparando.",

    icon:
      FilePenLine,

    badgeClassName:
      "border-brand/20 bg-brand/10 text-brand",

    cardClassName:
      "border-brand/20 bg-brand/[0.025]",

    iconWrapperClassName:
      "bg-brand/10 text-brand",

    arrowClassName:
      "text-brand",
  },

  pending_review: {
    label:
      "En revisión",

    pluralLabel:
      "En revisión",

    description:
      "Recetas enviadas al equipo de CociHub.",

    icon:
      Clock3,

    badgeClassName:
      "border-accent/35 bg-accent/15 text-warning",

    cardClassName:
      "border-accent/30 bg-accent/[0.045]",

    iconWrapperClassName:
      "bg-accent/15 text-warning",

    arrowClassName:
      "text-warning",
  },

  published: {
    label:
      "Publicada",

    pluralLabel:
      "Publicadas",

    description:
      "Recetas visibles para toda la comunidad.",

    icon:
      Send,

    badgeClassName:
      "border-secondary/30 bg-secondary/15 text-secondary-hover",

    cardClassName:
      "border-secondary/25 bg-secondary/[0.04]",

    iconWrapperClassName:
      "bg-secondary/15 text-secondary-hover",

    arrowClassName:
      "text-secondary-hover",
  },

  archived: {
    label:
      "Archivada",

    pluralLabel:
      "Archivadas",

    description:
      "Recetas retiradas de tu recetario activo.",

    icon:
      Archive,

    badgeClassName:
      "border-border bg-page-muted text-muted-foreground",

    cardClassName:
      "border-border bg-surface",

    iconWrapperClassName:
      "bg-page-muted text-muted-foreground",

    arrowClassName:
      "text-muted-foreground",
  },
} satisfies Record<
  RecipeStatus,
  {
    label:
      string;

    pluralLabel:
      string;

    description:
      string;

    icon:
      typeof FilePenLine;

    badgeClassName:
      string;

    cardClassName:
      string;

    iconWrapperClassName:
      string;

    arrowClassName:
      string;
  }
>;


function isRecipeStatus(
  value:
    string | undefined,
): value is RecipeStatus {
  return (
    value ===
      "draft" ||
    value ===
      "pending_review" ||
    value ===
      "published" ||
    value ===
      "archived"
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
    MyRecipeRow,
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


export default async function MyRecipesPage({
  searchParams,
}: PageProps) {
  const params =
    await searchParams;


  const requestedStatus =
    params?.status;


  const pageError =
    params?.error;


  const activeStatus =
    isRecipeStatus(
      requestedStatus,
    )
      ? requestedStatus
      : null;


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
      .select(
        "display_name, username, role, avatar_url",
      )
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
        "get_my_recipes",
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
    ) as MyRecipeRow[];


  // Render authorized recipe cards on the server. The interactive collection
  // receives only presentation nodes and title/status metadata.
  const items = recipeList.map((recipe) => ({
    id: recipe.id,
    title: recipe.title,
    status: recipe.status,
    card: <MyRecipeCard recipe={recipe} />,
  }));

  return (
    <main className="min-h-screen bg-page text-foreground">
      <PublicHeader />
      <div className="mx-auto w-full max-w-[1680px] px-4 py-7 sm:px-6 lg:px-10 2xl:px-16">
        <Link href="/mi-cocihub" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-brand">
          <ArrowLeft className="size-4" aria-hidden="true" /> Volver a Mi CociHub
        </Link>

        <header className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-serif text-4xl font-bold tracking-tight sm:text-5xl">Mis recetas</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
              Tu recetario personal. Continúa tus borradores y consulta el estado de las recetas que compartes con la comunidad.
            </p>
          </div>
          <Link href="/mi-cocihub/recetas/nueva" className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-inverse shadow-sm transition hover:bg-brand-hover lg:self-auto">
            <Plus className="size-5" aria-hidden="true" /> Crear nueva receta
          </Link>
        </header>

        {pageError ? (
          <div className="mt-6 flex gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-foreground" role="alert">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
            <p>No hemos podido abrir esa receta para editarla. Actualiza la página e inténtalo de nuevo.</p>
          </div>
        ) : null}

        <MyRecipesCollection key={activeStatus ?? "all"} items={items} initialStatus={activeStatus} />
      </div>
    </main>
  );
}

function MyRecipeCard({ recipe }: { recipe: MyRecipeRow }) {
  const config = statusConfig[recipe.status];
  const StatusIcon = config.icon;
  const imageUrl = buildRecipeImageUrl(recipe.image_path);
  const hasReviewNotes = recipe.status === "draft" && Boolean(recipe.review_notes);
  const dateInfo = getRecipeDateLabel(recipe);
  const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-inverse transition hover:bg-brand-hover";
  const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold transition hover:border-brand/50 hover:text-brand";

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition hover:border-brand/25 sm:flex-row">
      <div className="relative min-h-48 shrink-0 overflow-hidden bg-page-muted sm:min-h-56 sm:w-[31%] sm:max-w-[260px]">
        {imageUrl ? (
          <Image unoptimized src={imageUrl} alt={recipe.image_alt ?? recipe.title} fill sizes="(max-width: 640px) 100vw, 260px" className="object-cover transition duration-300 group-hover:scale-[1.025]" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <ChefHat className="size-10 opacity-60" aria-hidden="true" />
            <span className="text-sm">Sin imagen</span>
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${config.badgeClassName}`}>
            <StatusIcon className="size-3.5" aria-hidden="true" /> {config.label}
          </span>
          {hasReviewNotes ? <span className="rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-xs font-semibold text-brand">Cambios solicitados</span> : null}
        </div>
        <h3 className="font-serif text-2xl leading-tight font-bold [overflow-wrap:anywhere]">{recipe.title}</h3>
        <p className={`text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere] ${recipe.short_description ? "line-clamp-2" : "italic"}`}>
          {recipe.short_description || "Esta receta todavía no tiene una descripción breve."}
        </p>

        {hasReviewNotes ? (
          <div className="w-full rounded-xl border border-brand/20 bg-brand/5 p-3">
            <p className="text-sm font-semibold text-brand">Comentario de revisión</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground whitespace-pre-wrap [overflow-wrap:anywhere]">{recipe.review_notes}</p>
          </div>
        ) : null}

        <div className="mt-auto inline-flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays className="size-4 shrink-0" aria-hidden="true" /> {dateInfo.label} {formatDate(dateInfo.date)}
        </div>
        <div className="flex w-full flex-wrap items-start gap-2 pt-1">
          {recipe.status === "draft" ? (
            <Link href={`/mi-cocihub/recetas/${recipe.id}/editar`} className={primary}>
              <FilePenLine className="size-4 shrink-0" aria-hidden="true" /> {hasReviewNotes ? "Revisar cambios" : "Continuar editando"}
            </Link>
          ) : recipe.status === "pending_review" ? (
            <p className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm leading-6 text-foreground">
              El equipo de CociHub está revisando esta receta. No puedes editarla durante la revisión.
            </p>
          ) : recipe.status === "published" ? (
            <>
              <Link href={`/recipes/${recipe.slug}`} className={secondary}><Eye className="size-4 shrink-0" aria-hidden="true" /> Ver publicada</Link>
              <details className="max-w-full">
                <summary className={`cursor-pointer list-none ${secondary} [&::-webkit-details-marker]:hidden`}><FilePenLine className="size-4 shrink-0" aria-hidden="true" /> Editar receta</summary>
                <div className="mt-2 rounded-xl border border-accent/30 bg-accent/10 p-3">
                  <p className="text-sm leading-6">Se retirará temporalmente de publicación hasta superar una nueva revisión.</p>
                  <form action={reopenPublishedRecipeForEditing} className="mt-3">
                    <input type="hidden" name="recipeId" value={recipe.id} />
                    <button type="submit" className={primary}>Retirar y editar</button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-xl border border-border bg-page-muted px-4 py-3 text-sm text-muted-foreground"><Archive className="size-4" aria-hidden="true" /> Archivada</span>
          )}
        </div>
      </div>
    </article>
  );
}
