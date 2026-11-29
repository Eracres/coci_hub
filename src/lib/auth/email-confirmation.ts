import "server-only";

import {
  resolveAppOrigin,
} from "@/lib/auth/app-origin";


export const PENDING_CONFIRMATION_EMAIL_COOKIE =
  "cocihub_pending_confirmation_email";


export async function getAppOrigin() {
  return resolveAppOrigin({
    NODE_ENV:
      process.env.NODE_ENV,

    NEXT_PUBLIC_SITE_URL:
      process.env.NEXT_PUBLIC_SITE_URL,

    CODESPACE_NAME:
      process.env.CODESPACE_NAME,

    GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:
      process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN,

    VERCEL_ENV:
      process.env.VERCEL_ENV,

    VERCEL_URL:
      process.env.VERCEL_URL,
  });
}


export async function getEmailConfirmationRedirectUrl() {
  const origin =
    await getAppOrigin();

  return `${origin}/auth/confirm`;
}