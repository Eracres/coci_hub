"use server";

import {
  errorHasCode,
} from "@/lib/errors/supabase-error";

import {
  addRecipeComment,
  createRecipeCommentImageUpload,
  deleteRecipeComment,
  setRecipeCommentImages,
  updateRecipeComment,
  updateRecipeCommentWithImages,
  reserveRecipeCommentPublication,
  finalizeRecipeCommentPublication,
  reserveRecipeCommentReplacementImage,
  editRecipeCommentImages,
} from "@/services/recipes/recipe-comment-service";

/* =========================================================
   TYPES
========================================================= */

export type RecipeCommentActionResult = {
  success: boolean;
  message: string;
  commentId?: string;
  reason?: "publication_quota";
};

export type RecipeCommentImageUploadActionResult = {
  success: boolean;
  message: string;
  path?: string;
};

/* =========================================================
   CONFIGURATION
========================================================= */

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

/* =========================================================
   VALIDATION HELPERS
========================================================= */

function normalizeCommentBody(body: string) {
  return body.trim();
}

function validateCommentBody(
  body: string,
): string | null {
  if (body.length === 0) {
    return "Escribe un comentario antes de publicarlo.";
  }

  if (body.length > 2000) {
    return "El comentario no puede superar los 2000 caracteres.";
  }

  return null;
}

function validEditPaths(
  paths: unknown,
): paths is string[] {
  return (
    Array.isArray(paths) &&
    paths.length <= 3 &&
    paths.every(
      path =>
        typeof path === "string" &&
        path.length > 0 &&
        path === path.trim(),
    ) &&
    new Set(paths).size === paths.length
  );
}

function validEditSelection(
  expectedPaths: string[],
  removedPaths: string[],
): boolean {
  return (
    validEditPaths(expectedPaths) &&
    validEditPaths(removedPaths) &&
    removedPaths.every(
      path => expectedPaths.includes(path),
    )
  );
}

/* =========================================================
   ERROR HANDLING
========================================================= */

function getCommentErrorMessage(error: unknown) {
  if (errorHasCode(error, "42501")) {
    return "No tienes permisos para realizar esta acción.";
  }

  if (errorHasCode(error, "P0002") || errorHasCode(error, "PT404")) {
    return "No se encontró la receta, el comentario o tu perfil.";
  }

  if (errorHasCode(error, "22023")) {
    return "Los datos enviados no son válidos.";
  }

  if (errorHasCode(error, "PT409")) {
    return "El comentario ha cambiado. Vuelve a abrirlo antes de editar.";
  }

  if (errorHasCode(error, "PT429")) {
    return "Demasiadas subidas pendientes. Espera a que caduquen antes de volver a intentarlo.";
  }

  if (errorHasCode(error, "PZC05")) {
    return "La reserva de la foto ha caducado o no es válida. Vuelve a seleccionar la imagen.";
  }

  return "No se pudo completar la operación.";
}

function getCommentPublicationError(
  error: unknown,
): Pick<RecipeCommentActionResult, "message" | "reason"> {
  if (errorHasCode(error, "PT429")) {
    return {
      message: "Has alcanzado el límite de 10 comentarios por hora. Inténtalo más tarde.",
      reason: "publication_quota",
    };
  }

  return {
    message: getCommentErrorMessage(error),
  };
}

/* =========================================================
   ADD COMMENT
========================================================= */

export async function addRecipeCommentAction(
  recipeId: string,
  body: string,
): Promise<RecipeCommentActionResult> {
  const normalizedBody = normalizeCommentBody(body);

  const validationError =
    validateCommentBody(normalizedBody);

  if (validationError) {
    return {
      success: false,
      message: validationError,
    };
  }

  try {
    const commentId = await addRecipeComment(
      recipeId,
      normalizedBody,
    );

    return {
      success: true,
      message: "Comentario publicado.",
      commentId,
    };
  } catch (error) {
    console.error(
      "ADD RECIPE COMMENT ERROR:",
      error,
    );

    return {
      success: false,
      ...getCommentPublicationError(error),
    };
  }
}

/* =========================================================
   RESERVE EDIT IMAGE UPLOAD
   Legacy compatibility
========================================================= */

export async function createRecipeCommentImageUploadAction(
  commentId: string,
  mimeType: string,
): Promise<RecipeCommentImageUploadActionResult> {
  const normalizedCommentId = commentId.trim();

  if (!normalizedCommentId) {
    return {
      success: false,
      message: "El comentario no es válido.",
    };
  }

  if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
    return {
      success: false,
      message: "La foto debe ser JPG, PNG o WebP.",
    };
  }

  try {
    const upload = await createRecipeCommentImageUpload(
      normalizedCommentId,
      mimeType,
    );

    return {
      success: true,
      message: "Subida preparada.",
      path: upload.path,
    };
  } catch (error) {
    console.error(
      "CREATE RECIPE COMMENT IMAGE UPLOAD ERROR:",
      error,
    );

    return {
      success: false,
      message: getCommentErrorMessage(error),
    };
  }
}

/* =========================================================
   SET COMMENT IMAGES
========================================================= */

export async function setRecipeCommentImagesAction(
  commentId: string,
  imagePaths: string[],
): Promise<RecipeCommentActionResult> {
  const normalizedCommentId = commentId.trim();

  if (!normalizedCommentId) {
    return {
      success: false,
      message: "El comentario no es válido.",
    };
  }

  if (imagePaths.length > 3) {
    return {
      success: false,
      message: "Puedes adjuntar un máximo de 3 fotos.",
    };
  }

  const normalizedImagePaths = imagePaths.map(
    imagePath => imagePath.trim(),
  );

  if (
    normalizedImagePaths.some(
      imagePath => imagePath.length === 0,
    )
  ) {
    return {
      success: false,
      message: "Una de las imágenes no es válida.",
    };
  }

  if (
    new Set(normalizedImagePaths).size !==
    normalizedImagePaths.length
  ) {
    return {
      success: false,
      message: "Hay imágenes duplicadas.",
    };
  }

  try {
    await setRecipeCommentImages(
      normalizedCommentId,
      normalizedImagePaths,
    );

    return {
      success: true,
      message: "Fotos guardadas.",
    };
  } catch (error) {
    console.error(
      "SET RECIPE COMMENT IMAGES ERROR:",
      error,
    );

    return {
      success: false,
      message: getCommentErrorMessage(error),
    };
  }
}

/* =========================================================
   UPDATE COMMENT
========================================================= */

export async function updateRecipeCommentAction(
  commentId: string,
  body: string,
): Promise<RecipeCommentActionResult> {
  const normalizedBody = normalizeCommentBody(body);

  const validationError =
    validateCommentBody(normalizedBody);

  if (validationError) {
    return {
      success: false,
      message: validationError,
    };
  }

  try {
    await updateRecipeComment(
      commentId,
      normalizedBody,
    );

    return {
      success: true,
      message: "Comentario actualizado.",
    };
  } catch (error) {
    console.error(
      "UPDATE RECIPE COMMENT ERROR:",
      error,
    );

    return {
      success: false,
      message: getCommentErrorMessage(error),
    };
  }
}

/* =========================================================
   DELETE COMMENT
========================================================= */

export async function deleteRecipeCommentAction(
  commentId: string,
): Promise<RecipeCommentActionResult> {
  try {
    await deleteRecipeComment(commentId);

    return {
      success: true,
      message: "Comentario eliminado.",
    };
  } catch (error) {
    console.error(
      "DELETE RECIPE COMMENT ERROR:",
      error,
    );

    return {
      success: false,
      message: getCommentErrorMessage(error),
    };
  }
}

/* =========================================================
   ATOMIC COMMENT UPDATE
   Legacy compatibility
========================================================= */

export async function updateRecipeCommentWithImagesAction(
  commentId: string,
  body: string,
  addedImagePaths: string[],
): Promise<RecipeCommentActionResult> {
  if (
    typeof commentId !== "string" ||
    !commentId.trim() ||
    typeof body !== "string" ||
    !Array.isArray(addedImagePaths) ||
    addedImagePaths.length > 3 ||
    addedImagePaths.some(
      path =>
        typeof path !== "string" ||
        !path.trim(),
    )
  ) {
    return {
      success: false,
      message: "Los datos enviados no son válidos.",
    };
  }

  const normalizedBody = normalizeCommentBody(body);

  const validationError =
    validateCommentBody(normalizedBody);

  if (validationError) {
    return {
      success: false,
      message: validationError,
    };
  }

  const paths = addedImagePaths.map(
    path => path.trim(),
  );

  if (new Set(paths).size !== paths.length) {
    return {
      success: false,
      message: "Hay imágenes duplicadas.",
    };
  }

  try {
    await updateRecipeCommentWithImages(
      commentId.trim(),
      normalizedBody,
      paths,
    );

    return {
      success: true,
      message: paths.length > 0
        ? "Comentario y fotos actualizados."
        : "Comentario actualizado.",
    };
  } catch (error) {
    console.error(
      "ATOMIC RECIPE COMMENT UPDATE ERROR:",
      error,
    );

    return {
      success: false,
      message: getCommentErrorMessage(error),
    };
  }
}

/* =========================================================
   PREPARE ATOMIC COMMENT PUBLICATION
========================================================= */

export async function reserveRecipeCommentPublicationAction(
  recipeId: string,
  body: string,
  mimeTypes: string[],
): Promise<RecipeCommentActionResult & {
  paths?: string[];
}> {
  if (
    typeof recipeId !== "string" ||
    typeof body !== "string" ||
    !Array.isArray(mimeTypes) ||
    mimeTypes.length < 1 ||
    mimeTypes.length > 3 ||
    mimeTypes.some(
      type => !ALLOWED_IMAGE_TYPES.has(type),
    )
  ) {
    return {
      success: false,
      message: "Los datos enviados no son válidos.",
    };
  }

  const normalizedBody = normalizeCommentBody(body);

  const validationError =
    validateCommentBody(normalizedBody);

  if (validationError) {
    return {
      success: false,
      message: validationError,
    };
  }

  const extensions = mimeTypes.map(
    type => type === "image/jpeg"
      ? "jpg"
      : type === "image/png"
        ? "png"
        : "webp",
  );

  try {
    const reservation =
      await reserveRecipeCommentPublication(
        recipeId,
        normalizedBody,
        extensions,
      );

    return {
      success: true,
      message: "Publicación preparada.",
      ...reservation,
    };
  } catch (error) {
    return {
      success: false,
      message: errorHasCode(error, "PT429")
        ? "Tienes demasiadas publicaciones pendientes. Inténtalo más tarde."
        : getCommentErrorMessage(error),
    };
  }
}

/* =========================================================
   FINALIZE ATOMIC COMMENT PUBLICATION
========================================================= */

export async function finalizeRecipeCommentPublicationAction(
  commentId: string,
): Promise<RecipeCommentActionResult> {
  if (
    typeof commentId !== "string" ||
    !commentId.trim()
  ) {
    return {
      success: false,
      message: "La publicación no es válida.",
    };
  }

  try {
    await finalizeRecipeCommentPublication(commentId);

    return {
      success: true,
      message: "Comentario y fotos publicados.",
      commentId,
    };
  } catch (error) {
    return {
      success: false,
      ...getCommentPublicationError(error),
    };
  }
}

/* =========================================================
   RESERVE INDIVIDUAL REPLACEMENT IMAGE
   Phase I.6.1
========================================================= */

export async function reserveRecipeCommentReplacementImageAction(
  commentId: string,
  mimeType: string,
  expectedPaths: string[],
  removedPaths: string[],
): Promise<RecipeCommentImageUploadActionResult> {
  if (
    typeof commentId !== "string" ||
    !commentId.trim() ||
    !ALLOWED_IMAGE_TYPES.has(mimeType) ||
    !validEditSelection(expectedPaths, removedPaths) ||
    expectedPaths.length - removedPaths.length >= 3
  ) {
    return {
      success: false,
      message: "La selección de fotos no es válida.",
    };
  }

  try {
    const reservation =
      await reserveRecipeCommentReplacementImage(
        commentId.trim(),
        mimeType,
        expectedPaths,
        removedPaths,
      );

    return {
      success: true,
      message: "Subida preparada.",
      path: reservation.path,
    };
  } catch (error) {
    return {
      success: false,
      message: getCommentErrorMessage(error),
    };
  }
}

/* =========================================================
   ATOMIC INDIVIDUAL IMAGE EDITING
   Phase I.6.1
========================================================= */

export async function editRecipeCommentImagesAction(
  commentId: string,
  body: string,
  expectedBody: string,
  expectedPaths: string[],
  removedPaths: string[],
  addedPaths: string[],
): Promise<RecipeCommentActionResult> {
  if (
    typeof commentId !== "string" ||
    !commentId.trim() ||
    typeof body !== "string" ||
    typeof expectedBody !== "string" ||
    !validEditSelection(expectedPaths, removedPaths) ||
    !validEditPaths(addedPaths) ||
    addedPaths.some(
      path => expectedPaths.includes(path),
    ) ||
    expectedPaths.length -
      removedPaths.length +
      addedPaths.length > 3
  ) {
    return {
      success: false,
      message: "La selección de fotos no es válida.",
    };
  }

  const normalizedBody = normalizeCommentBody(body);

  const validationError =
    validateCommentBody(normalizedBody);

  if (validationError) {
    return {
      success: false,
      message: validationError,
    };
  }

  try {
    await editRecipeCommentImages(
      commentId.trim(),
      normalizedBody,
      expectedBody,
      expectedPaths,
      removedPaths,
      addedPaths,
    );

    return {
      success: true,
      message: "Comentario actualizado.",
    };
  } catch (error) {
    console.error(
      "INDIVIDUAL COMMENT IMAGE EDIT ERROR:",
      error,
    );

    return {
      success: false,
      message: getCommentErrorMessage(error),
    };
  }
}
