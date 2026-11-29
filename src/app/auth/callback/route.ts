import {
  NextResponse,
} from "next/server";

import {
  getAppOrigin,
} from "@/lib/auth/email-confirmation";

import {
  createClient,
} from "@/lib/supabase/server";


export async function GET(
  request: Request,
) {

  const requestUrl =
    new URL(request.url);

  const origin =
    await getAppOrigin();


  function redirectTo(
    pathname: string,
  ) {
    const response = NextResponse.redirect(
      new URL(pathname, origin),
    );

    response.headers.set(
      "Cache-Control",
      "no-store",
    );

    response.headers.set(
      "Referrer-Policy",
      "no-referrer",
    );

    return response;
  }


  // =====================================================
  // VALIDATE AUTHORIZATION CODE
  // =====================================================

  const code =
    requestUrl.searchParams.get("code");

  if (
    !code ||
    requestUrl.searchParams.getAll("code").length !== 1
  ) {
    return redirectTo(
      "/login?error=oauth-callback",
    );
  }


  // =====================================================
  // EXCHANGE CODE FOR SESSION
  // =====================================================

  const supabase =
    await createClient();

  const {
    error: exchangeError,
  } = await supabase.auth.exchangeCodeForSession(
    code,
  );

  if (exchangeError) {
    return redirectTo(
      "/login?error=oauth-failed",
    );
  }


  // =====================================================
  // VALIDATE SESSION
  // =====================================================

  const {
    data: claimsData,
    error: claimsError,
  } = await supabase.auth.getClaims();

  const userId =
    claimsData?.claims?.sub;

  if (
    claimsError ||
    !userId
  ) {
    return redirectTo(
      "/login?error=oauth-session",
    );
  }


  // =====================================================
  // LOAD USER PROFILE
  // =====================================================

  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select("username, role")
    .eq("id", userId)
    .single();

  if (
    profileError ||
    !profile
  ) {
    return redirectTo(
      "/login?error=profile-missing",
    );
  }


  // =====================================================
  // REDIRECT BY PROFILE
  // =====================================================

  if (!profile.username) {
    return redirectTo(
      "/complete-profile",
    );
  }

  if (profile.role === "admin") {
    return redirectTo("/admin");
  }

  return redirectTo("/mi-cocihub");
}