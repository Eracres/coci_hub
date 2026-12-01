import { z } from "zod";


export const ADMIN_FOOD_PAGE_SIZE = 25;


const catalogStatusSchema = z.enum([
  "all",
  "pending",
  "reviewed",
  "inactive",
]);


export type CatalogStatus =
  z.infer<typeof catalogStatusSchema>;


export type CatalogSearchParams = {
  q?: string | string[];
  status?: string | string[];
  edit?: string | string[];
  page?: string | string[];
};


function firstParam(
  value: string | string[] | undefined,
): string {
  return Array.isArray(value)
    ? value[0] ?? ""
    : value ?? "";
}


export function parseCatalogSearchParams(
  params: CatalogSearchParams,
) {

  const query = [
    ...firstParam(params.q).trim(),
  ].slice(0, 160).join("");

  const parsedStatus =
    catalogStatusSchema.safeParse(
      firstParam(params.status),
    );

  const rawPage = firstParam(params.page);

  const numericPage = Number(rawPage);

  const requestedPage =
    /^[0-9]+$/.test(rawPage) &&
    Number.isSafeInteger(numericPage) &&
    numericPage >= 1 &&
    numericPage <= 2147483647
      ? numericPage
      : 1;

  const rawEdit = firstParam(params.edit);

  const selected = z.string().uuid()
    .safeParse(rawEdit);

  const selectedId =
    selected.success
      ? selected.data.toLowerCase()
      : null;

  const editId =
    rawEdit === "new"
      ? "new"
      : selectedId ?? "";

  return {
    query,
    status:
      parsedStatus.success
        ? parsedStatus.data
        : "all" as const,
    requestedPage,
    selectedId,
    editId,
  };

}


export const adminFoodCatalogItemSchema = z.object({

  id: z.string().uuid(),

  name: z.string(),

  slug: z.string(),

  isActive: z.boolean(),

  allergenReviewedAt: z.string().nullable(),

  updatedAt: z.string(),

  aliases: z.array(z.string()),

  keywords: z.array(z.string()),

  allergenIds: z.array(z.string().uuid()),

});


export const adminFoodAllergenOptionSchema = z.object({

  id: z.string().uuid(),

  name: z.string(),

  slug: z.string(),

  position: z.number().int(),

});


const count = z.number().int().nonnegative();


export const adminFoodCatalogDataSchema = z.object({

  items: z.array(
    adminFoodCatalogItemSchema,
  ).max(ADMIN_FOOD_PAGE_SIZE),

  selectedItem:
    adminFoodCatalogItemSchema.nullable(),

  allergens: z.array(
    adminFoodAllergenOptionSchema,
  ),

  statistics: z.object({

    total: count,

    pending: count,

    reviewed: count,

    inactive: count,

  }),

  filteredTotal: count,

  page: z.number().int().positive(),

  pageSize: z.literal(ADMIN_FOOD_PAGE_SIZE),

  pageCount: z.number().int().positive(),

}).superRefine((data, ctx) => {

  const expectedPages = Math.max(
    1,
    Math.ceil(
      data.filteredTotal / ADMIN_FOOD_PAGE_SIZE,
    ),
  );

  const expectedItems = Math.max(
    0,
    Math.min(
      ADMIN_FOOD_PAGE_SIZE,
      data.filteredTotal -
        (data.page - 1) * ADMIN_FOOD_PAGE_SIZE,
    ),
  );

  if (
    data.page > data.pageCount ||
    data.pageCount !== expectedPages ||
    data.items.length !== expectedItems ||
    data.filteredTotal > data.statistics.total ||
    data.statistics.pending +
      data.statistics.reviewed !==
        data.statistics.total ||
    data.statistics.inactive > data.statistics.total
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Invalid catalog pagination metadata",
    });
  }

});


export type AdminFoodCatalogItem =
  z.infer<typeof adminFoodCatalogItemSchema>;


export type AdminFoodAllergenOption =
  z.infer<typeof adminFoodAllergenOptionSchema>;


export type AdminFoodCatalogData =
  z.infer<typeof adminFoodCatalogDataSchema>;
