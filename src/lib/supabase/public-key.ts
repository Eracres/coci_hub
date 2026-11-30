/* =========================================================
   CociHub
   AUD-143.3.1
   Public Supabase credential protection
========================================================= */

const PUBLIC_KEY_PATTERN =
  /^sb_publishable_[A-Za-z0-9_-]+$/;


/* =========================================================
   VALIDATE PUBLIC KEY
========================================================= */

export function assertPublicSupabaseKey(
  key: unknown,
): asserts key is string {

  if (
    typeof key !== "string"
    || key.trim().length === 0
  ) {

    throw new Error(
      "[CociHub Security] Missing public Supabase key.",
    );

  }


  /* =======================================================
     REJECT PRIVILEGED CREDENTIALS
  ======================================================= */

  if (
    key.trim().startsWith("sb_secret_")
  ) {

    throw new Error(
      "[CociHub Security] Privileged Supabase key detected in public configuration.",
    );

  }


  /* =======================================================
     REQUIRE MODERN PUBLISHABLE KEY
  ======================================================= */

  if (
    key !== key.trim()
    || !PUBLIC_KEY_PATTERN.test(key)
  ) {

    throw new Error(
      "[CociHub Security] Invalid public Supabase key. A modern publishable key is required.",
    );

  }

}