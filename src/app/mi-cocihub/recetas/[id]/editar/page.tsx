import { PublicHeader } from "@/components/layout/public-header";

import {
  ArrowLeft,
  Check,
  FilePenLine,
} from "lucide-react";

import Image from "next/image";
import Link from "next/link";

import {
  notFound,
  redirect,
} from "next/navigation";

import {
  RecipeEditorStepper,
  type RecipeEditorStep,
} from "@/components/recipes/recipe-editor-stepper";

import { createClient } from "@/lib/supabase/server";

import {
  buildRecipeImageUrl,
} from "@/lib/recipes/recipe-image-delivery";

import {
  parseRecipeImageSnapshot,
  type RecipeImageSnapshot,
} from "@/lib/recipes/versioned-image-workflow";

import {
  getMyRecipeForEditor,
} from "@/services/recipes/community-recipe-service";

import {
  getRecipeClassificationOptions,
  getRecipeClassificationRelations,
  getRecipeIngredients,
  getRecipeSteps,
} from "@/services/recipes/recipe-service";

import { AdditionalInfoForm } from "./additional-info-form";
import { BasicInfoForm } from "./basic-info-form";
import { ClassificationForm } from "./classification-form";
import { ImageForm } from "./image-form";
import { IngredientsForm } from "./ingredients-form";
import { ReviewForm } from "./review-form";
import { ServingsForm } from "./servings-form";
import { StepsForm } from "./steps-form";
import { TimesForm } from "./times-form";

/* =========================================================
   TYPES
========================================================= */

type EditorStep =
  | "basic"
  | "servings"
  | "classification"
  | "ingredients"
  | "steps"
  | "times"
  | "image"
  | "additional"
  | "review";

type EditMyRecipePageProps = {
  params: Promise<{
    id: string;
  }>;

  searchParams: Promise<{
    step?: string;
  }>;
};

type RecipeEditorDetailsRow = {
  preparation_minutes: number | null;
  elaboration_minutes: number | null;

  tips: string | null;
  substitutions: string | null;
  storage: string | null;
  freezing: string | null;
  reheating: string | null;

  source_type: string | null;
  source_title: string | null;
  source_author: string | null;
  source_page: string | null;
  source_url: string | null;
  source_notes: string | null;
};

type ProfileRow = {
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
};

/* =========================================================
   EDITOR STEPS
========================================================= */

const editorSteps: EditorStep[] = [
  "basic",
  "servings",
  "classification",
  "ingredients",
  "steps",
  "times",
  "image",
  "additional",
  "review",
];

const stepLabels: Record<EditorStep, string> = {
  basic: "Información básica",
  servings: "Raciones",
  classification: "Clasificación",
  ingredients: "Ingredientes",
  steps: "Elaboración",
  times: "Tiempos",
  image: "Imagen",
  additional: "Información adicional",
  review: "Revisar y enviar",
};

/* =========================================================
   HELPERS
========================================================= */

function isEditorStep(
  value: string | undefined,
): value is EditorStep {
  return editorSteps.includes(
    value as EditorStep,
  );
}

function hasText(value: string | null) {
  return Boolean(value?.trim());
}

/* =========================================================
   PAGE
========================================================= */

export default async function EditMyRecipePage({
  params,
  searchParams,
}: EditMyRecipePageProps) {
  const { id } = await params;

  const { step: requestedStep } =
    await searchParams;

  const supabase = await createClient();

  /* =======================================================
     AUTHENTICATION
  ======================================================= */

  const {
    data: claimsData,
    error: claimsError,
  } = await supabase.auth.getClaims();

  const claims =
    claimsData?.claims as
      | Record<string, unknown>
      | undefined;

  const userId =
    typeof claims?.sub === "string"
      ? claims.sub
      : null;

  if (claimsError || !userId) {
    redirect("/login?error=session-required");
  }

  /* =======================================================
     RECIPE
  ======================================================= */

  const recipe =
    await getMyRecipeForEditor(id, userId);

  if (!recipe) {
    notFound();
  }

  if (recipe.status !== "draft") {
    redirect("/mi-cocihub/recetas");
  }

  /* =======================================================
     RECIPE DATA + PROFILE
  ======================================================= */

  const [
    classificationRelations,
    ingredientGroups,
    recipeSteps,
    recipeDetailsResult,
    profileResult,
  ] = await Promise.all([
    getRecipeClassificationRelations(recipe.id),

    getRecipeIngredients(recipe.id),

    getRecipeSteps(recipe.id),

    supabase
      .from("recipes")
      .select(`
        preparation_minutes,
        elaboration_minutes,
        tips,
        substitutions,
        storage,
        freezing,
        reheating,
        source_type,
        source_title,
        source_author,
        source_page,
        source_url,
        source_notes
      `)
      .eq("id", recipe.id)
      .eq("author_id", userId)
      .single(),

    supabase
      .from("profiles")
      .select(
        "display_name, username, avatar_url",
      )
      .eq("id", userId)
      .single(),
  ]);

  if (recipeDetailsResult.error) {
    throw new Error(
      `No se pudieron obtener los datos complementarios de la receta: ${recipeDetailsResult.error.message}`,
    );
  }

  if (
    profileResult.error ||
    !profileResult.data
  ) {
    redirect("/login?error=profile-missing");
  }

  const recipeDetails =
    recipeDetailsResult.data as
      RecipeEditorDetailsRow;

  const profile =
    profileResult.data as ProfileRow;

  if (!profile.username) {
    redirect("/complete-profile");
  }

  /* =======================================================
     VERSIONED IMAGE SNAPSHOT

     Audit 14.4.3D.7.2B

     Load path, ALT and revision together.

     Do not read the revision separately from
     the image displayed to the editor.

     The revision must remain a string.
  ======================================================= */

  let imageSnapshot: RecipeImageSnapshot | null =
    null;

  if (requestedStep === "image") {
    const {
      data: snapshotData,
      error: snapshotError,
    } = await supabase.rpc(
      "get_my_recipe_image_snapshot",
      {
        p_recipe_id: recipe.id,
      },
    );

    if (snapshotError) {
      console.error(
        "COMMUNITY RECIPE IMAGE SNAPSHOT ERROR:",
        snapshotError.code,
      );

      throw new Error(
        "No se pudo obtener el estado actual de la imagen.",
      );
    }

    imageSnapshot = parseRecipeImageSnapshot(
      snapshotData,
      recipe.id,
    );

    if (!imageSnapshot) {
      throw new Error(
        "No se pudo verificar la revisión de la imagen.",
      );
    }
  }

  /*
   * On the image step, use the atomic snapshot.
   *
   * On other steps, retain the existing recipe
   * read contract.
   *
   * Explicit null values must not fall back
   * to an older recipe image.
   */

  const imagePath = imageSnapshot
    ? imageSnapshot.imagePath
    : recipe.image_path;

  const imageAlt = imageSnapshot
    ? imageSnapshot.imageAlt
    : recipe.image_alt;

  const imageUrl =
    buildRecipeImageUrl(imagePath);

  /* =======================================================
     REAL COMPLETION
  ======================================================= */

  const basicInfoComplete =
    Boolean(recipe.title.trim()) &&
    Boolean(recipe.slug.trim()) &&
    Boolean(recipe.short_description?.trim());

  const servingsComplete =
    recipe.base_servings !== null &&
    recipe.base_servings > 0;

  const classificationComplete =
    Boolean(recipe.recipe_type_id) &&
    Boolean(recipe.difficulty) &&
    classificationRelations.categoryIds.length > 0;

  const ingredientCount =
    ingredientGroups.reduce(
      (total, group) =>
        total + group.ingredients.length,
      0,
    );

  const ingredientsComplete =
    ingredientCount > 0;

  const stepsComplete =
    recipeSteps.length > 0;

  /* =======================================================
     TIMES VALIDATION
  ======================================================= */

  const stepDurations = recipeSteps.map(
    (step) => {
      const value =
        step.durationMinutes.trim();

      if (!/^\d+$/.test(value)) {
        return null;
      }

      const duration = Number(value);

      return Number.isSafeInteger(duration) &&
        duration >= 0
        ? duration
        : null;
    },
  );

  const allStepDurationsKnown =
    stepDurations.length > 0 &&
    stepDurations.every(
      (duration) => duration !== null,
    );

  const stepDurationTotal =
    stepDurations.reduce<number>(
      (total, duration) =>
        total + (duration ?? 0),
      0,
    );

  const timesComplete =
    recipeDetails.preparation_minutes !== null &&
    Number.isInteger(
      recipeDetails.preparation_minutes,
    ) &&
    recipeDetails.preparation_minutes >= 1 &&
    recipeDetails.preparation_minutes <= 10080 &&
    recipeDetails.elaboration_minutes !== null &&
    allStepDurationsKnown &&
    recipeDetails.elaboration_minutes ===
      stepDurationTotal;

  /* =======================================================
     IMAGE COMPLETION
  ======================================================= */

  const imageComplete =
    Boolean(imagePath) &&
    Boolean(imageAlt?.trim());

  /* =======================================================
     ADDITIONAL INFORMATION
  ======================================================= */

  const additionalInfoComplete =
    hasText(recipeDetails.tips) ||
    hasText(recipeDetails.substitutions) ||
    hasText(recipeDetails.storage) ||
    hasText(recipeDetails.freezing) ||
    hasText(recipeDetails.reheating) ||
    hasText(recipeDetails.source_type) ||
    hasText(recipeDetails.source_title) ||
    hasText(recipeDetails.source_author) ||
    hasText(recipeDetails.source_page) ||
    hasText(recipeDetails.source_url) ||
    hasText(recipeDetails.source_notes);

  /* =======================================================
     TOTAL TIME
  ======================================================= */

  const totalMinutes =
    (recipeDetails.preparation_minutes ?? 0) +
    (recipeDetails.elaboration_minutes ?? 0);

  /* =======================================================
     REVIEW CHECKLIST
  ======================================================= */

  const reviewChecklist = [
    {
      key: "basic",
      label: "Información básica",
      complete: basicInfoComplete,
      href: `/mi-cocihub/recetas/${recipe.id}/editar?step=basic`,
    },
    {
      key: "servings",
      label: "Raciones",
      complete: servingsComplete,
      href: `/mi-cocihub/recetas/${recipe.id}/editar?step=servings`,
    },
    {
      key: "classification",
      label: "Clasificación",
      complete: classificationComplete,
      href: `/mi-cocihub/recetas/${recipe.id}/editar?step=classification`,
    },
    {
      key: "ingredients",
      label: "Ingredientes",
      complete: ingredientsComplete,
      href: `/mi-cocihub/recetas/${recipe.id}/editar?step=ingredients`,
    },
    {
      key: "steps",
      label: "Elaboración",
      complete: stepsComplete,
      href: `/mi-cocihub/recetas/${recipe.id}/editar?step=steps`,
    },
    {
      key: "times",
      label: "Tiempos",
      complete: timesComplete,
      href: `/mi-cocihub/recetas/${recipe.id}/editar?step=times`,
    },
    {
      key: "image",
      label: "Imagen",
      complete: imageComplete,
      href: `/mi-cocihub/recetas/${recipe.id}/editar?step=image`,
    },
  ];

  /* =======================================================
     REQUIRED PROGRESS
  ======================================================= */

  const requiredTotal =
    reviewChecklist.length;

  const completedRequired =
    reviewChecklist.filter(
      (item) => item.complete,
    ).length;

  const progressPercentage = Math.round(
    (completedRequired / requiredTotal) * 100,
  );

  /* =======================================================
     CAN SUBMIT
  ======================================================= */

  const canSubmitForReview =
    reviewChecklist.every(
      (item) => item.complete,
    );

  /* =======================================================
     DEFAULT STEP
  ======================================================= */

  let defaultStep: EditorStep = "review";

  if (!basicInfoComplete) {
    defaultStep = "basic";
  } else if (!servingsComplete) {
    defaultStep = "servings";
  } else if (!classificationComplete) {
    defaultStep = "classification";
  } else if (!ingredientsComplete) {
    defaultStep = "ingredients";
  } else if (!stepsComplete) {
    defaultStep = "steps";
  } else if (!timesComplete) {
    defaultStep = "times";
  } else if (!imageComplete) {
    defaultStep = "image";
  }

  /* =======================================================
     CURRENT STEP
  ======================================================= */

  if (!isEditorStep(requestedStep)) {
    redirect(
      `/mi-cocihub/recetas/${recipe.id}/editar?step=${defaultStep}`,
    );
  }

  const activeStep = requestedStep;

  /*
   * Never render an image editor with an
   * unknown or fabricated revision.
   */

  if (
    activeStep === "image" &&
    !imageSnapshot
  ) {
    throw new Error(
      "El estado inicial de la imagen no está disponible.",
    );
  }

  /* =======================================================
     CLASSIFICATION OPTIONS
  ======================================================= */

  const classificationOptions =
    activeStep === "classification"
      ? await getRecipeClassificationOptions()
      : null;

  /* =======================================================
     STEPPER
  ======================================================= */

  const completion: Record<EditorStep, boolean> = {
    basic: basicInfoComplete,
    servings: servingsComplete,
    classification: classificationComplete,
    ingredients: ingredientsComplete,
    steps: stepsComplete,
    times: timesComplete,
    image: imageComplete,
    additional: additionalInfoComplete,
    review: false,
  };

  const stepperItems: RecipeEditorStep[] =
    editorSteps.map((step) => ({
      key: step,
      label: stepLabels[step],
      href: `/mi-cocihub/recetas/${recipe.id}/editar?step=${step}`,
      completed: completion[step],
      current: step === activeStep,
      optional: step === "additional",
      final: step === "review",
    }));

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <main className="min-h-screen bg-page text-foreground">

      {/* PERSONAL NAVIGATION */}

      <PublicHeader />

      {/* CONTENT */}

      <div className="mx-auto w-full max-w-[1680px] px-4 pb-12 pt-6 sm:px-6 lg:px-10 2xl:px-16">

        {/* BACK */}

        <Link
          href="/mi-cocihub/recetas"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-brand"
        >
          <ArrowLeft
            className="size-4"
            aria-hidden="true"
          />

          Volver a Mis recetas
        </Link>

        {/* EDITOR HEADER */}

        <section className="mt-5 grid gap-5 border-b border-border pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(270px,360px)] lg:items-center">

          <div className="flex min-w-0 items-center gap-3 sm:gap-5">

            <span className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-page-muted shadow-sm sm:size-24" aria-hidden="true">
              {imageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element -- Same private editor preview URL; no shared image optimization. */
                <img
                  src={imageUrl}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <Image
                  src="/brand/cocihub-mark-outline.webp"
                  alt=""
                  width={68}
                  height={68}
                  className="size-10 object-contain sm:size-[68px]"
                />
              )}
            </span>

            <div className="min-w-0">

              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
                Editor de recetas
              </p>

              <div className="mt-1 flex flex-wrap items-center gap-3">

                <h1 className="min-w-0 break-words font-serif text-3xl font-bold tracking-tight sm:text-4xl xl:text-5xl">
                  {recipe.title}
                </h1>

                <span className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-[color:var(--ch-feedback-warning-fg)]">

                  <FilePenLine
                    className="size-3.5"
                    aria-hidden="true"
                  />

                  Borrador

                </span>

              </div>

              <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">
                Completa tu receta paso a paso.
                Puedes editarla en cualquier momento
                antes de enviarla a revisión.
              </p>

            </div>

          </div>

          {/* REQUIRED PROGRESS */}

          <div className="rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm sm:px-5">

            <div className="flex flex-wrap items-center justify-between gap-2">

              <div className="flex items-center gap-2.5">

                <span className="flex size-7 items-center justify-center rounded-full bg-secondary-hover text-inverse">

                  <Check
                    className="size-4"
                    aria-hidden="true"
                  />

                </span>

                <p className="text-sm font-bold">
                  {completedRequired} de{" "}
                  {requiredTotal} apartados
                  obligatorios
                </p>

              </div>

              <span className="rounded-full border border-secondary/25 bg-secondary/10 px-3 py-1 text-sm font-bold text-secondary-hover">
                {progressPercentage} %
              </span>

            </div>

            <div
              className="mt-4 h-3 overflow-hidden rounded-full bg-page-muted"
              role="progressbar"
              aria-label="Progreso de la receta"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercentage}
            >

              <div
                className="h-full rounded-full bg-secondary-hover transition-[width]"
                style={{
                  width: `${progressPercentage}%`,
                }}
              />

            </div>

          </div>

        </section>

        {/* EDITOR */}

        <div className="mt-6 grid min-w-0 items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)] 2xl:grid-cols-[268px_minmax(0,1fr)] 2xl:gap-6">

          <RecipeEditorStepper
            steps={stepperItems}
          />

          <div className="min-w-0">

            {/* 01 BASIC */}

            {activeStep === "basic" ? (

              <BasicInfoForm
                recipeId={recipe.id}
                nextStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=servings`}
                initialValues={{
                  title: recipe.title,
                  slug: recipe.slug,
                  shortDescription:
                    recipe.short_description,
                  introduction:
                    recipe.introduction,
                }}
              />

            ) : null}

            {/* 02 SERVINGS */}

            {activeStep === "servings" ? (

              <ServingsForm
                recipeId={recipe.id}
                initialValue={
                  recipe.base_servings
                }
                previousStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=basic`}
                nextStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=classification`}
              />

            ) : null}

            {/* 03 CLASSIFICATION */}

            {activeStep === "classification" &&
            classificationOptions ? (

              <ClassificationForm
                recipeId={recipe.id}
                recipeTypes={
                  classificationOptions.recipeTypes
                }
                categories={
                  classificationOptions.categories
                }
                tags={
                  classificationOptions.tags
                }
                initialValues={{
                  recipeTypeId:
                    recipe.recipe_type_id,
                  difficulty:
                    recipe.difficulty,
                  categoryIds:
                    classificationRelations.categoryIds,
                  tagIds:
                    classificationRelations.tagIds,
                }}
                previousStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=servings`}
                nextStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=ingredients`}
              />

            ) : null}

            {/* 04 INGREDIENTS */}

            {activeStep === "ingredients" ? (

              <IngredientsForm
                recipeId={recipe.id}
                initialGroups={ingredientGroups}
                previousStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=classification`}
                nextStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=steps`}
              />

            ) : null}

            {/* 05 STEPS */}

            {activeStep === "steps" ? (

              <StepsForm
                recipeId={recipe.id}
                initialSteps={recipeSteps}
                previousStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=ingredients`}
                nextStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=times`}
              />

            ) : null}

            {/* 06 TIMES */}

            {activeStep === "times" ? (

              <TimesForm
                recipeId={recipe.id}
                recipeSteps={recipeSteps}
                initialValues={{
                  preparationMinutes:
                    recipeDetails.preparation_minutes,
                  elaborationMinutes:
                    recipeDetails.elaboration_minutes,
                }}
                previousStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=steps`}
                nextStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=image`}
              />

            ) : null}

            {/* 07 VERSIONED IMAGE */}

            {activeStep === "image" &&
            imageSnapshot ? (

              <ImageForm
                key={recipe.id}
                recipeId={recipe.id}
                initialImagePath={
                  imageSnapshot.imagePath
                }
                initialImageUrl={imageUrl}
                initialImageAlt={
                  imageSnapshot.imageAlt
                }
                initialImageRevision={
                  imageSnapshot.revision
                }
                previousStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=times`}
                nextStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=additional`}
              />

            ) : null}

            {/* 08 ADDITIONAL INFO */}

            {activeStep === "additional" ? (

              <AdditionalInfoForm
                recipeId={recipe.id}
                initialValues={{
                  tips:
                    recipeDetails.tips,
                  substitutions:
                    recipeDetails.substitutions,
                  storage:
                    recipeDetails.storage,
                  freezing:
                    recipeDetails.freezing,
                  reheating:
                    recipeDetails.reheating,
                  sourceType:
                    recipeDetails.source_type,
                  sourceTitle:
                    recipeDetails.source_title,
                  sourceAuthor:
                    recipeDetails.source_author,
                  sourcePage:
                    recipeDetails.source_page,
                  sourceUrl:
                    recipeDetails.source_url,
                  sourceNotes:
                    recipeDetails.source_notes,
                }}
                previousStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=image`}
                nextStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=review`}
              />

            ) : null}

            {/* 09 REVIEW */}

            {activeStep === "review" ? (

              <ReviewForm
                recipeId={recipe.id}
                title={recipe.title}
                shortDescription={
                  recipe.short_description
                }
                imageUrl={imageUrl}
                imageAlt={imageAlt}
                baseServings={
                  recipe.base_servings
                }
                difficulty={recipe.difficulty}
                ingredientCount={ingredientCount}
                stepCount={recipeSteps.length}
                times={{
                  preparationMinutes:
                    recipeDetails.preparation_minutes,
                  elaborationMinutes:
                    recipeDetails.elaboration_minutes,
                  totalMinutes,
                }}
                checklist={reviewChecklist}
                canSubmit={canSubmitForReview}
                previousStepHref={`/mi-cocihub/recetas/${recipe.id}/editar?step=additional`}
              />

            ) : null}

          </div>

        </div>

      </div>

    </main>
  );
}