"use server";

import { revalidatePath } from "next/cache";

import {
  errorHasCode,
} from "@/lib/errors/supabase-error";

import {
  createClient,
} from "@/lib/supabase/server";


export type SubmitRecipeReviewResult = {
  success: boolean;
  message?: string;
};


/* =========================================================
   SUBMIT COMMUNITY RECIPE FOR REVIEW
========================================================= */

export async function submitMyRecipeForReviewAction(
  recipeId: string,
): Promise<SubmitRecipeReviewResult> {

  const supabase = await createClient();


  /* =======================================================
     AUTHENTICATION
  ======================================================= */

  const {
    data: claimsData,
    error: claimsError,
  } = await supabase.auth.getClaims();

  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {

    return {

      success: false,

      message:
        "Tu sesión ha caducado. Vuelve a iniciar sesión.",

    };

  }


  /* =======================================================
     REVIEW HISTORY

     Used only for the user-facing success message.
     PostgreSQL independently determines the notification
     submission type inside its transaction.
  ======================================================= */

  const {
    data: recipeBeforeSubmission,
    error: recipeBeforeSubmissionError,
  } = await supabase

    .rpc(
      "get_recipe_review_info",
      {
        p_recipe_id: recipeId,
      },
    )

    .maybeSingle();


  if (
    recipeBeforeSubmissionError
    || !recipeBeforeSubmission
  ) {

    console.error(
      "GET RECIPE REVIEW HISTORY ERROR:",
      recipeBeforeSubmissionError,
    );

    return {

      success: false,

      message:
        "No se pudo comprobar la información de revisión de la receta.",

    };

  }


  const reviewInfo = recipeBeforeSubmission as {
    review_notes: string | null;
  };

  const submissionType =
    reviewInfo.review_notes?.trim()
      ? "resubmission"
      : "new";


  /* =======================================================
     SUBMIT RECIPE
  ======================================================= */

  const { error } = await supabase.rpc(
    "submit_my_recipe_for_review",
    {
      p_recipe_id: recipeId,
    },
  );


  if (error) {

    if (errorHasCode(error, "42501")) {

      return {

        success: false,

        message:
          "No tienes permiso para enviar esta receta a revisión.",

      };

    }


    if (errorHasCode(error, "P0002")) {

      return {

        success: false,

        message:
          "No se encontró la receta.",

      };

    }


    if (errorHasCode(error, "22023")) {

      return {

        success: false,

        message:
          "La receta todavía no cumple todos los requisitos para enviarse a revisión.",

      };

    }


    console.error(
      "SUBMIT COMMUNITY RECIPE REVIEW ERROR:",
      error,
    );

    return {

      success: false,

      message:
        "No se pudo enviar la receta a revisión.",

    };

  }


  /* =======================================================
     CACHE

     The notification has already been registered
     in the database transaction.
  ======================================================= */

  revalidatePath(
    `/mi-cocihub/recetas/${recipeId}/editar`,
  );

  revalidatePath("/mi-cocihub/recetas");

  revalidatePath("/mi-cocihub");


  /* =======================================================
     RESULT
  ======================================================= */

  return {

    success: true,

    message:
      submissionType === "resubmission"
        ? "La receta corregida se ha enviado de nuevo a revisión."
        : "La receta se ha enviado a revisión.",

  };

}