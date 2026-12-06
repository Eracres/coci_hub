import {
  createClient,
} from "@/lib/supabase/server";

import {
  downloadRecipeImage,
} from "@/lib/supabase/recipe-image-reader";

import {
  handleRecipeImageRequest,
} from "@/lib/recipes/recipe-image-delivery";


/* =========================================================
   ROUTE CONFIGURATION
========================================================= */

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const maxDuration = 30;


/* =========================================================
   AUTHORIZED IMAGE DELIVERY

   AUD-143.6.2.2.E

   Authorization: current application user.
   Download: restricted technical server identity.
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

      async authorize(path) {

        const supabase = await getClient();

        const { data, error } = await supabase.rpc(

          "can_read_recipe_image_object",

          {
            p_name: path,
          },

        );

        if (error) {

          throw new Error(
            "Recipe image authorization failed."
          );

        }

        return data === true;

      },

      async download(path) {

        return downloadRecipeImage(path);

      },

    },

    {
      recheckAuthorization: true,
    },

  );

}
