import { NextResponse, type NextRequest } from "next/server";
import {
  getPasswordRecoveryConfig,
  packRecoveryCookie,
  readRecoveryParams,
  RECOVERY_COOKIE,
  RECOVERY_RESULT_COOKIE,
  recoveryCookieOptions,
} from "@/lib/auth/password-recovery";

export async function GET(request: NextRequest) {
  const config = await getPasswordRecoveryConfig();
  if (!config) {
    return new NextResponse(null, {
      status: 404,
      headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" },
    });
  }

  // This route is a token handoff, NOT an OTP exchange. A mail scanner or
  // a prefetch must not consume the one-time token or create a login session.
  const token = readRecoveryParams(request.nextUrl.searchParams);
  const destination = token ? "/reset-password" : "/forgot-password?error=invalid-or-expired";
  const response = NextResponse.redirect(new URL(destination, config.origin), 303);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.cookies.set(
    RECOVERY_COOKIE,
    token ? packRecoveryCookie(token) : "",
    recoveryCookieOptions(config.origin, token ? 600 : 0),
  );
  response.cookies.set(RECOVERY_RESULT_COOKIE, "", recoveryCookieOptions(config.origin, 0));
  return response;
}
