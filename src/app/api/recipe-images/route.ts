import {
  createClient,
} from "@/lib/supabase/server";

import {
  handleRecipeImageRequest,
} from "@/lib/recipes/recipe-image-delivery";


/* =========================================================
   ROUTE CONFIGURATION
========================================================= */

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const maxDuration = 30;


const RECIPE_IMAGES_BUCKET =
  "recipe-images";


/* =========================================================
   AUTHORIZED IMAGE DELIVERY
========================================================= */

export async function GET(request: Request) {

  let client:
    ReturnType<typeof createClient> | undefined;


  function getClient() {

    client ??= createClient();

    return client;

  }


  return handleRecipeImageRequest(

    request,

    {

      /* ===================================================
         VERIFY CURRENT RECIPE VISIBILITY
      =================================================== */

      async authorize(path) {

        const supabase =
          await getClient();


        const {
          data,
          error,
        } = await supabase.rpc(

          "can_read_recipe_image_object",

          {
            p_name: path,
          },

        );


        if (error) {

          throw new Error(
            "Recipe image authorization failed.",
          );

        }


        return data === true;

      },


      /* ===================================================
         DOWNLOAD WITH CURRENT USER PERMISSIONS
      =================================================== */

      async download(path) {

        const supabase =
          await getClient();


        const {
          data,
          error,
        } = await supabase.storage

          .from(RECIPE_IMAGES_BUCKET)

          .download(

            path,

            {},

            {

              cache: "no-store",

              signal: AbortSignal.timeout(
                10_000,
              ),

            },

          );


        if (error) {

          throw new Error(
            "Recipe image download failed.",
          );

        }


        return data;

      },

    },

  );

}