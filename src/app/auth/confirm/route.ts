import {
  cookies,
} from "next/headers";

import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  getAppOrigin,
  PENDING_CONFIRMATION_EMAIL_COOKIE,
} from "@/lib/auth/email-confirmation";

import {
  createClient,
} from "@/lib/supabase/server";


function confirmationRedirect(
  origin: string,
  success: boolean,
) {
  const destination = success
    ? "/"
    : "/register/check-email?error=invalid-or-expired";

  const response = NextResponse.redirect(
    new URL(destination, origin),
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


async function clearPendingConfirmationEmail() {
  const cookieStore =
    await cookies();

  cookieStore.delete(
    PENDING_CONFIRMATION_EMAIL_COOKIE,
  );
}


export async function GET(
  request: NextRequest,
) {

  // =====================================================
  // TRUSTED APPLICATION ORIGIN
  // =====================================================

  const origin =
    await getAppOrigin();


  // =====================================================
  // VALIDATE CONFIRMATION PARAMETERS
  // =====================================================

  const searchParams =
    request.nextUrl.searchParams;

  const tokenHash =
    searchParams.get("token_hash");

  const type =
    searchParams.get("type");


  if (
    searchParams.getAll("token_hash").length !== 1 ||
    searchParams.getAll("type").length !== 1 ||
    !tokenHash ||
    tokenHash.length > 512 ||
    /\s/.test(tokenHash) ||
    (
      type !== "email" &&
      type !== "signup"
    )
  ) {
    return confirmationRedirect(
      origin,
      false,
    );
  }


  // =====================================================
  // VERIFY EMAIL TOKEN
  // =====================================================

  const supabase =
    await createClient();

  const {
    data,
    error,
  } = await supabase.auth.verifyOtp({
    type,
    token_hash: tokenHash,
  });


  // =====================================================
  // REJECT FAILED CONFIRMATION
  // =====================================================

  if (
    error ||
    !data.user ||
    !data.session
  ) {
    console.warn(
      "EMAIL CONFIRMATION FAILED",
      {
        code:
          error?.code ??
          "missing-confirmed-session",
      },
    );

    return confirmationRedirect(
      origin,
      false,
    );
  }


  // =====================================================
  // SUCCESSFUL CONFIRMATION
  // =====================================================

  await clearPendingConfirmationEmail();

  return confirmationRedirect(
    origin,
    true,
  );
}