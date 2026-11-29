type AppOriginEnvironment = {
  NODE_ENV?: string;
  NEXT_PUBLIC_SITE_URL?: string;
  CODESPACE_NAME?: string;
  GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN?: string;
  VERCEL_ENV?: string;
  VERCEL_URL?: string;
};


function validateOrigin(
  value: string,
  allowLocalHttp = false,
): string {
  const normalized = value.trim();

  if (
    !normalized ||
    /[\s\\]/.test(normalized)
  ) {
    throw new Error(
      "Invalid CociHub application origin",
    );
  }

  let url: URL;

  try {
    url = new URL(normalized);
  } catch {
    throw new Error(
      "Invalid CociHub application origin",
    );
  }

  const isLocalHost = [
    "localhost",
    "127.0.0.1",
    "[::1]",
  ].includes(url.hostname);

  const validProtocol =
    url.protocol === "https:" ||
    (
      allowLocalHttp &&
      isLocalHost &&
      url.protocol === "http:"
    );

  if (
    !validProtocol ||
    (!allowLocalHttp && isLocalHost) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    normalized.includes("?") ||
    normalized.includes("#")
  ) {
    throw new Error(
      "Invalid CociHub application origin",
    );
  }

  return url.origin;
}


export function resolveAppOrigin(
  env: AppOriginEnvironment,
): string {

  // =====================================================
  // DEVELOPMENT
  // =====================================================

  if (env.NODE_ENV === "development") {
    const codespaceName =
      env.CODESPACE_NAME?.trim();

    const codespaceDomain =
      env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN?.trim();

    if (codespaceName && codespaceDomain) {
      return validateOrigin(
        `https://${codespaceName}-3000.${codespaceDomain}`,
      );
    }

    return validateOrigin(
      env.NEXT_PUBLIC_SITE_URL?.trim() ||
        "http://localhost:3000",
      true,
    );
  }


  // =====================================================
  // VERCEL PREVIEW
  // =====================================================

  if (env.VERCEL_ENV === "preview") {
    const deploymentHost =
      env.VERCEL_URL?.trim();

    if (!deploymentHost) {
      throw new Error(
        "Missing VERCEL_URL for CociHub preview",
      );
    }

    return validateOrigin(
      `https://${deploymentHost}`,
    );
  }


  // =====================================================
  // PRODUCTION
  // =====================================================

  const siteUrl =
    env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!siteUrl) {
    throw new Error(
      "NEXT_PUBLIC_SITE_URL is required",
    );
  }

  return validateOrigin(siteUrl);
}