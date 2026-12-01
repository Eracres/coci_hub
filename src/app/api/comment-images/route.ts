import {
  createClient,
} from "@/lib/supabase/server";

import {
  downloadCommentImage,
} from "@/lib/supabase/recipe-image-reader";

import {
  handleRecipeImageRequest,
  isValidCommentImagePath,
} from "@/lib/recipes/recipe-image-delivery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request: Request) {

  let client:
    ReturnType<typeof createClient> | undefined;

  return handleRecipeImageRequest(

    request,

    {
      async authorize(path) {

        client ??= createClient();

        const supabase = await client;

        const { data, error } = await supabase.rpc(
          "can_read_comment_image_object",
          { p_name: path },
        );

        if (error) {
          throw new Error("Comment image authorization failed.");
        }

        return data === true;

      },

      async download(path) {
        return downloadCommentImage(path);
      },
    },

    {
      validatePath: isValidCommentImagePath,
      recheckAuthorization: true,
    },

  );

}
