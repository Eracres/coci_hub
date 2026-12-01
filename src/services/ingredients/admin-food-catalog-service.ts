import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  adminFoodCatalogDataSchema,
  type AdminFoodCatalogData,
  type CatalogStatus,
} from "@/schemas/admin-food-catalog-query-schema";


export type {
  AdminFoodCatalogItem,
  AdminFoodAllergenOption,
  AdminFoodCatalogData,
} from "@/schemas/admin-food-catalog-query-schema";


type CatalogRequest = {
  query: string;
  status: CatalogStatus;
  requestedPage: number;
  selectedId: string | null;
};


export async function getAdminFoodCatalogData(
  request: CatalogRequest,
): Promise<AdminFoodCatalogData> {

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "admin_get_food_catalog_page",
    {
      p_query: request.query,
      p_status: request.status,
      p_page: request.requestedPage,
      p_selected_id: request.selectedId,
    },
  );

  if (error) {
    throw new Error(
      `No se pudo cargar el catálogo de alimentos: ${error.message}`,
    );
  }

  return adminFoodCatalogDataSchema.parse(data);

}
