import type { NextConfig } from "next";

import {
  assertPublicSupabaseKey,
} from "./src/lib/supabase/public-key";


/* =========================================================
   PUBLIC CREDENTIAL SECURITY
   AUD-143.3.1
========================================================= */

assertPublicSupabaseKey(
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

/* =========================================================
   SUPABASE REMOTE IMAGES
========================================================= */

type RemotePatterns = NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
>;

const remotePatterns: RemotePatterns = [];

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();

if (supabaseUrl) {
  const parsedSupabaseUrl = new URL(supabaseUrl);

  remotePatterns.push({
    protocol:
      parsedSupabaseUrl.protocol === "http:"
        ? "http"
        : "https",

    hostname: parsedSupabaseUrl.hostname,

    port: parsedSupabaseUrl.port,

    pathname: "/storage/v1/object/public/profile-avatars/**",
  });
}

/* =========================================================
   GITHUB CODESPACES
========================================================= */

const codespaceName =
  process.env.CODESPACE_NAME;

const codespaceDomain =
  process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;

const codespaceOrigin =
  process.env.NODE_ENV === "development" &&
    codespaceName &&
    codespaceDomain
    ? `${codespaceName}-3000.${codespaceDomain}`
    : undefined;

/* =========================================================
   NEXT.JS CONFIGURATION
========================================================= */

const nextConfig: NextConfig = {
  /* =======================================================
     TURBOPACK
  ======================================================= */

  turbopack: {
    root: process.cwd(),
  },

  /* =======================================================
     IMAGES
  ======================================================= */

  images: {
    formats: [
      "image/avif",
      "image/webp",
    ],

    localPatterns: [
      {
        pathname: "/**",
        search: "",
      },
    ],

    remotePatterns,
  },

  /* =======================================================
     CODESPACES DEVELOPMENT
  ======================================================= */

  ...(codespaceOrigin
    ? {
      allowedDevOrigins: [
        codespaceOrigin,
      ],
    }
    : {}),

  /* =======================================================
     SERVER ACTIONS
  ======================================================= */

  experimental: {
    serverActions: {
      /*
       * CociHub admite fotografías de hasta 5 MB.
       * Reservamos espacio adicional para los
       * datos y cabeceras del formulario.
       */

      bodySizeLimit: "6mb",

      /*
       * Mantener la compatibilidad con el
       * entorno de desarrollo de Codespaces.
       */

      ...(codespaceOrigin
        ? {
          allowedOrigins: [
            codespaceOrigin,
            "localhost:3000",
          ],
        }
        : {}),
    },
  },
};

export default nextConfig;
