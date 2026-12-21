"use server";

import {
  revalidatePath,
} from "next/cache";

import {
  categorySchema,
  normalizeCategory,
} from "@/schemas/category-schema";

import {
  createCategory,
  deleteCategory,
} from "@/services/categories/category-service";


export type CategoryActionResult = {
  success: boolean;

  message?: string;

  fieldErrors?: {
    name?: string[];
    description?: string[];
  };
};


export async function createCategoryAction(
  formData: FormData,
): Promise<CategoryActionResult> {
  const validation =
    categorySchema.safeParse({
      name:
        formData.get("name"),

      description:
        formData.get(
          "description",
        ),
    });

  if (!validation.success) {
    return {
      success: false,

      fieldErrors:
        validation.error
          .flatten()
          .fieldErrors,
    };
  }

  const normalized =
    normalizeCategory(
      validation.data,
    );

  try {
    await createCategory(
      normalized,
    );

    revalidatePath(
      "/admin/categories",
    );

    revalidatePath(
      "/admin/recipes",
    );

    return {
      success: true,
      message:
        "Categoría creada correctamente.",
    };
  } catch (error) {
    console.error(
      "CREATE CATEGORY ERROR:",
      error,
    );

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return {
        success: false,

        fieldErrors: {
          name: [
            "Ya existe una categoría con ese nombre o slug.",
          ],
        },
      };
    }

    return {
      success: false,
      message:
        "No se pudo crear la categoría.",
    };
  }
}


export async function deleteCategoryAction(
  categoryId: string,
): Promise<void> {
  if (!categoryId) {
    return;
  }

  try {
    await deleteCategory(
      categoryId,
    );

    revalidatePath(
      "/admin/categories",
    );
  } catch (error) {
    console.error(
      "DELETE CATEGORY ERROR:",
      error,
    );
  }
}
// Editorial UI: recheck the association count immediately before calling
// the existing deletion RPC. This is not a transactional database constraint.
export async function deleteEmptyCategoryAction(categoryId: string): Promise<CategoryActionResult> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(categoryId)) {
    return { success: false, message: "Categoría no válida." };
  }
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) return { success: false, message: "No autorizado." };
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", userId).single();
  if (profileError || profile?.role !== "admin") return { success: false, message: "No autorizado." };
  const { count, error } = await supabase.from("recipe_categories").select("recipe_id", { count: "exact", head: true }).eq("category_id", categoryId);
  if (error || count !== 0) return { success: false, message: "No se puede eliminar: hay recetas vinculadas o no se ha podido comprobar el catálogo." };
  try {
    await deleteCategory(categoryId);
    revalidatePath("/admin/categories");
    revalidatePath("/admin/recipes");
    return { success: true, message: "Categoría eliminada." };
  } catch {
    return { success: false, message: "No se pudo eliminar la categoría." };
  }
}
