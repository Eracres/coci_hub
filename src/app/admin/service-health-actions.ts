"use server";

import { getAdminServiceHealth } from "@/services/admin/admin-service-health-service";

/** Explicit operator action. No mutation, revalidation, mail or worker invocation. */
export async function checkAdminServiceHealth() {
  return await getAdminServiceHealth();
}
