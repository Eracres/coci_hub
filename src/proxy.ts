import {
  NextResponse,
  type NextRequest,
} from "next/server";

import {
  updateSession,
} from "@/lib/supabase/proxy";


/* =========================================================
   INTERNAL NOTIFICATION WORKER
========================================================= */

const NOTIFICATION_WORKER_PATH =
  "/api/internal/notifications/process";

const COMMENT_CLEANUP_WORKER_PATH =
  "/api/internal/comment-cleanup/process";

const RECIPE_CLEANUP_WORKER_PATH =
  "/api/internal/recipe-cleanup/process";


/* =========================================================
   REQUEST PROXY
========================================================= */

export async function proxy(request: NextRequest) {

  // This endpoint uses independent server-to-server
  // authorization instead of user session cookies.

  if (

    request.nextUrl.pathname ===
      NOTIFICATION_WORKER_PATH
    || request.nextUrl.pathname ===
      COMMENT_CLEANUP_WORKER_PATH
    || request.nextUrl.pathname ===
      RECIPE_CLEANUP_WORKER_PATH

  ) {

    return NextResponse.next();

  }


  return await updateSession(request);

}


/* =========================================================
   PROXY MATCHER
========================================================= */

export const config = {

  matcher: [

    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",

  ],

};
