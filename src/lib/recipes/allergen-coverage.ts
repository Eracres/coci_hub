import { z } from "zod";


const count = z.number().int().nonnegative();


export const allergenCoverageSchema = z.object({

  total: count,

  matchedReviewed: count,

  matchedPendingReview: count,

  unknown: count,

  ambiguous: count,

  invalid: count,

}).strict().refine(

  (data) =>
    data.total ===
      data.matchedReviewed +
      data.matchedPendingReview +
      data.unknown +
      data.ambiguous +
      data.invalid,

  "Inconsistent allergen coverage totals",

);


export type AllergenCoverage =
  z.infer<typeof allergenCoverageSchema>;


export const ALLERGEN_SAFETY_NOTICE =
  "La ausencia de un alérgeno en esta lista no garantiza " +
  "que esté ausente. Comprueba siempre el etiquetado de " +
  "los productos y el riesgo de contaminación cruzada.";


export function getAllergenCoverageMessage(

  coverage: AllergenCoverage | null,

  displayedIngredientCount: number,

): string {

  if (
    !coverage ||
    coverage.total !== displayedIngredientCount
  ) {

    return "No se ha podido verificar la cobertura del análisis alimentario.";

  }

  if (coverage.total === 0) {

    return "No hay ingredientes disponibles para el análisis alimentario.";

  }

  if (coverage.matchedReviewed === coverage.total) {

    return (
      "Todos los ingredientes tienen una identificación " +
      "con revisión registrada en el catálogo. " +
      "Esto no certifica la ausencia de alérgenos."
    );

  }

  return (
    `Información alimentaria incompleta: ` +
    `${coverage.matchedReviewed} de ${coverage.total} ` +
    `ingredientes identificados con revisión registrada.`
  );

}
