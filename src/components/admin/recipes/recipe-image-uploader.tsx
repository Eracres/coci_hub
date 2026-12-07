import {
  AlertTriangle,
} from "lucide-react";

import Link from "next/link";

import {
  getAdminRecipeImageStateAction,
} from "@/app/admin/recipes/[id]/edit/versioned-image-actions";

import {
  VersionedRecipeImageEditor,
} from "@/components/admin/recipes/versioned-recipe-image-editor";

/* =========================================================
   TYPES
========================================================= */

type RecipeImageUploaderProps = {
  recipeId: string;
  initialImagePath: string | null;
};

/* =========================================================
   SERVER COMPONENT
========================================================= */

export async function RecipeImageUploader({
  recipeId,
  initialImagePath,
}: RecipeImageUploaderProps) {
  const result =
    await getAdminRecipeImageStateAction(
      recipeId,
    );

  if (!result.success) {
    return (
      <section
        role="alert"
        className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900"
      >
        <h2 className="flex items-center gap-2 font-semibold">
          <AlertTriangle
            className="size-5"
            aria-hidden="true"
          />

          Editor de imagen no disponible
        </h2>

        <p className="mt-3 text-sm">
          {result.message}
        </p>

        <Link
          href="/admin/recipes"
          className="mt-4 inline-block text-sm font-semibold underline"
        >
          Volver a recetas
        </Link>
      </section>
    );
  }

  // The page and the image snapshot were read separately.
  // Do not open an editor with contradictory initial data.

  if (
    result.snapshot.imagePath !==
    initialImagePath
  ) {
    return (
      <section
        role="alert"
        className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900"
      >
        <h2 className="flex items-center gap-2 font-semibold">
          <AlertTriangle
            className="size-5"
            aria-hidden="true"
          />

          La imagen de la receta ha cambiado
        </h2>

        <p className="mt-3 text-sm">
          No se pudo obtener un estado inicial coherente.
          Recarga la página antes de editar la fotografía.
        </p>
      </section>
    );
  }

  return (
    <VersionedRecipeImageEditor
      key={recipeId}
      initialSnapshot={result.snapshot}
      status={result.status}
    />
  );
}