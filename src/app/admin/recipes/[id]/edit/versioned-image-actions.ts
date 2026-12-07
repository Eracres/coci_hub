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
  parseRecipeImageSnapshot,
  type RecipeImageCommand,
  type RecipeImageSnapshot,
  type RecipeImageWorkflowPort,
  type RecipeImageWorkflowResult,
} from "@/lib/recipes/versioned-image-workflow";

/* =========================================================
   TYPES
========================================================= */

export type AdminImageActionResult =
  RecipeImageWorkflowResult & {
    fieldErrors?: {
      imageAlt?: string[];
    };
  };

export type AdminEditableRecipeStatus =
  | "draft"
  | "published"
  | "archived";

export type AdminImageStateResult =
  | {
      success: true;
      snapshot: RecipeImageSnapshot;
      status: AdminEditableRecipeStatus;
    }
  | {
      success: false;
      message: string;
    };

/* =========================================================
   ADMINISTRATIVE AUTHORIZATION
========================================================= */

async function getAdminImageContext(
  recipeId: string,
) {
  if (!isRecipeImageRecipeId(recipeId)) {
    return null;
  }

  const supabase = await createClient();

  const {
    data: claimsData,
    error: claimsError,
  } = await supabase.auth.getClaims();

  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    return null;
  }

  // Server Actions require independent authorization.
  // Never rely exclusively on the administrative layout.

  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (
    profileError ||
    !profile ||
    profile.role !== "admin"
  ) {
    return null;
  }

  const {
    data: recipe,
    error: recipeError,
  } = await supabase
    .from("recipes")
    .select("id,status,slug")
    .eq("id", recipeId)
    .maybeSingle();

  if (recipeError || !recipe) {
    return null;
  }

  const status = recipe.status;

  // Preserve the dedicated moderation interface.

  if (
    status !== "draft" &&
    status !== "published" &&
    status !== "archived"
  ) {
    return null;
  }

  return {
    supabase,
    recipe,
    status: status as AdminEditableRecipeStatus,
  };
}

/* =========================================================
   READ VERSIONED SNAPSHOT
========================================================= */

export async function getAdminRecipeImageStateAction(
  recipeId: string,
): Promise<AdminImageStateResult> {
  try {
    const context =
      await getAdminImageContext(recipeId);

    if (!context) {
      return {
        success: false,
        message:
          "No tienes autorización para editar la imagen de esta receta.",
      };
    }

    const { data, error } =
      await context.supabase.rpc(
        "get_my_recipe_image_snapshot",
        {
          p_recipe_id: recipeId,
        },
      );

    if (error) {
      return {
        success: false,
        message:
          "No se pudo consultar la imagen de la receta.",
      };
    }

    const snapshot =
      parseRecipeImageSnapshot(data, recipeId);

    if (!snapshot) {
      return {
        success: false,
        message:
          "No se pudo obtener una revisión válida de la imagen.",
      };
    }

    return {
      success: true,
      snapshot,
      status: context.status,
    };
  } catch {
    return {
      success: false,
      message:
        "No se pudo consultar el estado de la imagen.",
    };
  }
}

/* =========================================================
   REVALIDATION
========================================================= */

function revalidateAdminImagePaths(
  recipeId: string,
  slug: string,
) {
  revalidatePath("/admin/recipes");

  revalidatePath(
    `/admin/recipes/${recipeId}/edit`,
  );

  revalidatePath(
    `/admin/recipes/${recipeId}/preview`,
  );

  revalidatePath(
    `/mi-cocihub/recetas/${recipeId}/editar`,
  );

  revalidatePath("/mi-cocihub/recetas");
  revalidatePath("/mi-cocihub");

  revalidatePath("/recipes");

  if (slug) {
    revalidatePath(
      `/recipes/${slug}`,
    );
  }

  revalidatePath("/");
}

/* =========================================================
   SHARED VERSIONED WORKFLOW
========================================================= */

async function executeAdminImageCommand(
  command: RecipeImageCommand,
): Promise<AdminImageActionResult> {
  const {
    recipeId,
    expectedRevision,
  } = command;

  if (
    !isRecipeImageRecipeId(recipeId) ||
    !isRecipeImageRevision(expectedRevision)
  ) {
    return {
      success: false,
      code: "invalid",
      message:
        "La solicitud de edición no es válida.",
    };
  }

  try {
    const context =
      await getAdminImageContext(recipeId);

    if (!context) {
      return {
        success: false,
        code: "unavailable",
        message:
          "No tienes autorización para modificar esta receta.",
      };
    }

    const {
      supabase,
      recipe,
      status,
    } = context;

    // Published recipes require a main image.
    // Replacement and ALT editing remain available.

    if (
      command.kind === "detach" &&
      status === "published"
    ) {
      return {
        success: false,
        code: "invalid",
        message:
          "Una receta publicada debe conservar su fotografía principal. Puedes sustituirla o cambiar primero el estado de la receta.",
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

      async reserve(
        id,
        revision,
        extension,
      ) {
        return await supabase.rpc(
          "reserve_recipe_image_upload",
          {
            p_recipe_id: id,
            p_expected_revision: revision,
            p_extension: extension,
          },
        );
      },

      async upload(
        path,
        file,
        contentType,
      ) {
        return await supabase.storage
          .from("recipe-images")
          .upload(path, file, {
            upsert: false,
            contentType,
            cacheControl: "0",
          });
      },

      async finalize(
        id,
        reservationId,
        alt,
      ) {
        return await supabase.rpc(
          "finalize_recipe_image_upload",
          {
            p_recipe_id: id,
            p_reservation_id:
              reservationId,
            p_image_alt: alt,
          },
        );
      },

      async edit(
        id,
        revision,
        path,
        alt,
      ) {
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

    const result =
      await executeRecipeImageWorkflow(
        port,
        command,
      );

    if (result.success) {
      revalidateAdminImagePaths(
        recipeId,
        recipe.slug,
      );
    }

    return result;
  } catch {
    return {
      success: false,
      code: "uncertain",
      message:
        "No se pudo confirmar la operación. Recarga la receta antes de volver a intentarlo.",
    };
  }
}

/* =========================================================
   SAVE IMAGE OR ALT
========================================================= */

export async function saveAdminRecipeImageVersionedAction(
  recipeId: string,
  expectedRevision: string,
  formData: FormData,
): Promise<AdminImageActionResult> {
  if (!(formData instanceof FormData)) {
    return {
      success: false,
      code: "invalid",
      message:
        "El formulario no es válido.",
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
      message:
        "Revisa el texto alternativo.",
      fieldErrors:
        validation.error.flatten()
          .fieldErrors,
    };
  }

  const file = formData.get("file");

  if (
    file !== null &&
    !(file instanceof File)
  ) {
    return {
      success: false,
      code: "invalid",
      message:
        "El archivo seleccionado no es válido.",
    };
  }

  return executeAdminImageCommand({
    kind: "save",
    recipeId,
    expectedRevision,
    imageAlt: validation.data.imageAlt,
    file,
  });
}

/* =========================================================
   DETACH IMAGE
========================================================= */

export async function detachAdminRecipeImageVersionedAction(
  recipeId: string,
  expectedRevision: string,
): Promise<AdminImageActionResult> {
  return executeAdminImageCommand({
    kind: "detach",
    recipeId,
    expectedRevision,
  });
}