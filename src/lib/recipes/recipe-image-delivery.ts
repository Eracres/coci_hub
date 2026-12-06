/* =========================================================
   CociHub
   AUD-143.3
   Recipe image delivery
========================================================= */

export const RECIPE_IMAGE_ENDPOINT =
  "/api/recipe-images";

const MAX_IMAGE_SIZE =
  5 * 1024 * 1024;

const RECIPE_IMAGE_PATH_PATTERN =
  /^recipes\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/main(-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?\.(jpg|jpeg|png|webp)$/;


/* =========================================================
   DELIVERY CONTRACT
========================================================= */

type RecipeImageDeliveryDependencies = {

  authorize(
    path: string,
  ): Promise<boolean>;

  download(
    path: string,
  ): Promise<Blob | null>;

};


/* =========================================================
   VALIDATE IMAGE PATH
========================================================= */

export function isValidRecipeImagePath(
  path: unknown,
): path is string {

  return (

    typeof path === "string"

    && path === path.trim()

    && RECIPE_IMAGE_PATH_PATTERN.test(path)

  );

}


/* =========================================================
   BUILD INTERNAL IMAGE URL
========================================================= */

export function buildRecipeImageUrl(

  path: string | null | undefined,

  version?: number,

): string | null {

  if (!isValidRecipeImagePath(path)) {

    return null;

  }


  const params = new URLSearchParams({
    path,
  });


  if (

    version !== undefined

    && Number.isSafeInteger(version)

    && version >= 0

  ) {

    params.set(
      "v",
      String(version),
    );

  }


  return `${RECIPE_IMAGE_ENDPOINT}?${params}`;

}


/* =========================================================
   RESPONSE SECURITY
========================================================= */

function getSecurityHeaders() {

  return {

    "Cache-Control":
      "private, no-store, max-age=0",

    "CDN-Cache-Control":
      "no-store",

    "Vercel-CDN-Cache-Control":
      "no-store",

    "X-Content-Type-Options":
      "nosniff",

    "Referrer-Policy":
      "no-referrer",

    "Cross-Origin-Resource-Policy":
      "same-origin",

    "Content-Security-Policy":
      "default-src 'none'; sandbox",

    Vary:
      "Cookie",

  };

}


function errorResponse(status: number) {

  return new Response(null, {

    status,

    headers: getSecurityHeaders(),

  });

}


/* =========================================================
   EXPECTED IMAGE MIME TYPE
========================================================= */

function getExpectedContentType(path: string) {

  if (path.endsWith(".png")) {

    return "image/png";

  }

  if (path.endsWith(".webp")) {

    return "image/webp";

  }

  return "image/jpeg";

}


/* =========================================================
   VERIFY IMAGE SIGNATURE
========================================================= */

function hasValidImageSignature(

  bytes: Uint8Array,

  contentType: string,

): boolean {

  if (contentType === "image/jpeg") {

    return (

      bytes.length >= 3

      && bytes[0] === 0xff

      && bytes[1] === 0xd8

      && bytes[2] === 0xff

    );

  }


  if (contentType === "image/png") {

    const signature = [
      0x89, 0x50, 0x4e, 0x47,
      0x0d, 0x0a, 0x1a, 0x0a,
    ];

    return (

      bytes.length >= signature.length

      && signature.every(
        (value, index) =>
          bytes[index] === value,
      )

    );

  }


  if (contentType === "image/webp") {

    return (

      bytes.length >= 12

      && bytes[0] === 0x52

      && bytes[1] === 0x49

      && bytes[2] === 0x46

      && bytes[3] === 0x46

      && bytes[8] === 0x57

      && bytes[9] === 0x45

      && bytes[10] === 0x42

      && bytes[11] === 0x50

    );

  }


  return false;

}


/* =========================================================
   HANDLE IMAGE REQUEST
========================================================= */

export async function handleRecipeImageRequest(

  request: Request,

  dependencies: RecipeImageDeliveryDependencies,

  options: {
    validatePath?: (path: unknown) => path is string;
    recheckAuthorization?: boolean;
  } = {},

): Promise<Response> {

  /* =======================================================
     1. VALIDATE METHOD
  ======================================================= */

  if (request.method !== "GET") {

    return new Response(null, {

      status: 405,

      headers: {

        ...getSecurityHeaders(),

        Allow: "GET",

      },

    });

  }


  /* =======================================================
     2. VALIDATE REQUEST PARAMETERS
  ======================================================= */

  const params =
    new URL(request.url).searchParams;

  const paths = params.getAll("path");

  if (

    paths.length !== 1

    || !(options.validatePath ?? isValidRecipeImagePath)(paths[0])

  ) {

    return errorResponse(400);

  }


  const path = paths[0];


  /* =======================================================
     3. AUTHORIZE AND DOWNLOAD
  ======================================================= */

  try {

    const authorized =
      await dependencies.authorize(path);


    if (authorized !== true) {

      return errorResponse(404);

    }


    const image =
      await dependencies.download(path);


    if (!image) {

      return errorResponse(404);

    }


    /* =====================================================
       4. VALIDATE IMAGE SIZE AND TYPE
    ===================================================== */

    if (

      image.size <= 0

      || image.size > MAX_IMAGE_SIZE

    ) {

      return errorResponse(502);

    }


    const contentType =
      getExpectedContentType(path);


    const buffer =
      await image.arrayBuffer();


    if (

      !hasValidImageSignature(

        new Uint8Array(buffer),

        contentType,

      )

    ) {

      return errorResponse(502);

    }


    /* =====================================================
       5. RETURN IMAGE WITHOUT SHARED CACHE
    ===================================================== */

    if (
      options.recheckAuthorization &&
      await dependencies.authorize(path) !== true
    ) {
      return errorResponse(404);
    }

    return new Response(buffer, {

      status: 200,

      headers: {

        ...getSecurityHeaders(),

        "Content-Type":
          contentType,

        "Content-Length":
          String(buffer.byteLength),

        "Content-Disposition":
          "inline",

      },

    });

  } catch {

    // Never expose raw database errors,
    // session information or internal credentials.

    return errorResponse(503);

  }

}

/* =========================================================
   COMMUNITY COMMENT IMAGE PATHS
========================================================= */

export const COMMENT_IMAGE_ENDPOINT =
  "/api/comment-images";

const COMMENT_IMAGE_PATH_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

export function isValidCommentImagePath(
  path: unknown,
): path is string {

  return (
    typeof path === "string" &&
    path === path.trim() &&
    COMMENT_IMAGE_PATH_PATTERN.test(path)
  );

}

export function buildCommentImageUrl(
  path: unknown,
): string | null {

  if (!isValidCommentImagePath(path)) {
    return null;
  }

  return `${COMMENT_IMAGE_ENDPOINT}?${new URLSearchParams({ path })}`;

}
