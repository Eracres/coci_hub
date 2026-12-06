"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

import {
  communityRecipeImageSchema,
} from "@/schemas/community-recipe-image-schema";

import {
  executeRecipeImageWorkflow,
  isRecipeImageRecipeId,
  isRecipeImageRevision,
  type RecipeImageWorkflowPort,
  type RecipeImageWorkflowResult,
  type RecipeImageCommand,
} from "@/lib/recipes/versioned-image-workflow";

type ImageActionResult = RecipeImageWorkflowResult & {
  fieldErrors?: {
    imageAlt?: string[];
  };
};

async function executeOwnedDraftCommand(
  command: RecipeImageCommand,
): Promise<ImageActionResult> {
  const { recipeId, expectedRevision } = command;

  if (
    !isRecipeImageRecipeId(recipeId) ||
    !isRecipeImageRevision(expectedRevision)
  ) {
    return {
      success: false,
      code: "invalid",
      message: "La solicitud de edición no es válida.",
    };
  }

  try {
    const supabase = await createClient();

    const {
      data: claimsData,
      error: claimsError,
    } = await supabase.auth.getClaims();

    const userId = claimsData?.claims?.sub;

    if (claimsError || !userId) {
      return {
        success: false,
        code: "unavailable",
        message: "Tu sesión ha caducado. Vuelve a iniciar sesión.",
      };
    }

    const { data: recipe, error: recipeError } =
      await supabase
        .from("recipes")
        .select("id,status")
        .eq("id", recipeId)
        .eq("author_id", userId)
        .maybeSingle();

    if (
      recipeError ||
      !recipe ||
      recipe.status !== "draft"
    ) {
      return {
        success: false,
        code: "unavailable",
        message: "No se encontró una receta que puedas editar.",
      };
    }

    const port: RecipeImageWorkflowPort = {
      async snapshot(id) {
        return await supabase.rpc(
          "get_my_recipe_image_snapshot",
          {
            p_recipe_id: id,
          },
        );
      },

      async reserve(id, revision, extension) {
        return await supabase.rpc(
          "reserve_recipe_image_upload",
          {
            p_recipe_id: id,
            p_expected_revision: revision,
            p_extension: extension,
          },
        );
      },

      async upload(path, file, contentType) {
        return await supabase.storage
          .from("recipe-images")
          .upload(path, file, {
            upsert: false,
            contentType,
            cacheControl: "0",
          });
      },

      async finalize(id, reservationId, alt) {
        return await supabase.rpc(
          "finalize_recipe_image_upload",
          {
            p_recipe_id: id,
            p_reservation_id: reservationId,
            p_image_alt: alt,
          },
        );
      },

      async edit(id, revision, path, alt) {
        return await supabase.rpc(
          "update_my_recipe_image_if_version",
          {
            p_recipe_id: id,
            p_expected_revision: revision,
            p_image_path: path,
            p_image_alt: alt,
          },
        );
      },
    };

    const result = await executeRecipeImageWorkflow(
      port,
      command,
    );

    if (result.success) {
      revalidatePath(`/mi-cocihub/recetas/${recipeId}/editar`);
      revalidatePath("/mi-cocihub/recetas");
      revalidatePath("/mi-cocihub");
    }

    return result;

  } catch {
    return {
      success: false,
      code: "uncertain",
      message:
        "No se pudo confirmar el cambio. Recarga la receta.",
    };
  }
}

export async function saveMyRecipeImageVersionedAction(
  recipeId: string,
  expectedRevision: string,
  formData: FormData,
): Promise<ImageActionResult> {
  if (!(formData instanceof FormData)) {
    return {
      success: false,
      code: "invalid",
      message: "El formulario no es válido.",
    };
  }

  const validation =
    communityRecipeImageSchema.safeParse({
      imageAlt: formData.get("imageAlt"),
    });

  if (!validation.success) {
    return {
      success: false,
      code: "invalid",
      message: "Revisa el texto alternativo de la imagen.",
      fieldErrors:
        validation.error.flatten().fieldErrors,
    };
  }

  const entry = formData.get("file");

  if (entry !== null && !(entry instanceof File)) {
    return {
      success: false,
      code: "invalid",
      message: "El archivo seleccionado no es válido.",
    };
  }

  return executeOwnedDraftCommand({
    kind: "save",
    recipeId,
    expectedRevision,
    imageAlt: validation.data.imageAlt,
    file: entry,
  });
}

export async function deleteMyRecipeImageVersionedAction(
  recipeId: string,
  expectedRevision: string,
): Promise<ImageActionResult> {
  return executeOwnedDraftCommand({
    kind: "detach",
    recipeId,
    expectedRevision,
  });
}
