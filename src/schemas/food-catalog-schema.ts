import { z } from "zod";


export const FOOD_CATALOG_LIMITS = {
  name: 120,
  slug: 140,
  term: 160,
  aliases: 100,
  keywords: 100,
  allergenIds: 64,
} as const;


const controlCharacters =
  /[\u0000-\u001f\u007f-\u009f]/u;

const alphanumeric =
  /[\p{L}\p{N}]/u;


function foodTerm(
  maxLength: number,
  label: string,
) {
  return z
    .string()
    .refine(
      (value) => !controlCharacters.test(value),
      `${label}: no se permiten caracteres de control.`,
    )
    .refine(
      (value) => alphanumeric.test(value),
      `${label}: debe contener letras o números.`,
    )
    .refine(
      (value) => [...value.trim()].length <= maxLength,
      `${label}: máximo ${maxLength} caracteres.`,
    )
    .transform(
      (value) => value.trim(),
    );
}


export const foodCatalogSchema = z.object({

  foodItemId:
    z.string().uuid().nullable(),

  name:
    foodTerm(
      FOOD_CATALOG_LIMITS.name,
      "Nombre del alimento",
    ),

  slug:
    z.string()
      .refine(
        (value) => !controlCharacters.test(value),
        "El slug contiene caracteres de control.",
      )
      .transform(
        (value) => value.trim(),
      )
      .pipe(
        z.string()
          .max(
            FOOD_CATALOG_LIMITS.slug,
            "El slug no puede superar 140 caracteres.",
          )
          .regex(
            /^[a-z0-9]+(-[a-z0-9]+)*$/,
            "Utiliza letras minúsculas, números y guiones en el slug.",
          ),
      ),

  aliases:
    z.array(
      foodTerm(
        FOOD_CATALOG_LIMITS.term,
        "Alias",
      ),
    ).max(
      FOOD_CATALOG_LIMITS.aliases,
      "No se permiten más de 100 alias.",
    ),

  keywords:
    z.array(
      foodTerm(
        FOOD_CATALOG_LIMITS.term,
        "Keyword",
      ),
    ).max(
      FOOD_CATALOG_LIMITS.keywords,
      "No se permiten más de 100 keywords.",
    ),

  allergenIds:
    z.array(
      z.string().uuid(),
    ).max(
      FOOD_CATALOG_LIMITS.allergenIds,
      "Demasiados identificadores de alérgenos.",
    ),

  isActive:
    z.boolean(),

  markAllergensReviewed:
    z.boolean(),

});


export type FoodCatalogInput =
  z.infer<typeof foodCatalogSchema>;
