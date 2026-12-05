import { createClient } from "@/lib/supabase/server";

import {
  buildCommentImageUrl,
} from "@/lib/recipes/recipe-image-delivery";

/* =========================================================
   TYPES
========================================================= */

export type RecipeCommentImage = {
  path: string;
  url: string;
};

export type RecipeCommentImageUpload = {
  path: string;
};

export type RecipeComment = {
  id: string;
  authorId: string;
  authorDisplayName: string;
  authorAvatarUrl: string | null;
  body: string;
  images: RecipeCommentImage[];
  createdAt: string;
  updatedAt: string;
  isOwn: boolean;
};

export type RecipeCommentCursor = {
  createdAt: string;
  id: string;
};

export type RecipeCommentsResult = {
  comments: RecipeComment[];
  isAuthenticated: boolean;
  totalCount: number;
  hasMore: boolean;
  nextCursor: RecipeCommentCursor | null;
};

type RecipeCommentRow = {
  comment_id: string;
  author_id: string;
  author_display_name: string;
  author_avatar_url: string | null;
  body: string;
  image_paths: string[];
  created_at: string;
  updated_at: string;
  is_own: boolean | null;
};

/* =========================================================
   HELPERS
========================================================= */

function getImageExtension(mimeType: string) {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";

    case "image/png":
      return "png";

    case "image/webp":
      return "webp";

    default:
      return null;
  }
}

/* =========================================================
   GET COMMENTS
========================================================= */

const COMMENT_PAGE_SIZE = 10;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    UUID_PATTERN.test(value);
}

function isCursorTimestamp(value: unknown): value is string {
  return typeof value === "string" &&
    value.length <= 64 &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(value) &&
    Number.isFinite(Date.parse(value));
}

function isCommentCursor(
  value: unknown,
): value is RecipeCommentCursor {
  if (!value || typeof value !== "object") {
    return false;
  }

  const cursor = value as Record<string, unknown>;

  return isUuid(cursor.id) &&
    isCursorTimestamp(cursor.createdAt);
}

function isCommentRow(
  value: unknown,
): value is RecipeCommentRow {
  if (!value || typeof value !== "object") {
    return false;
  }

  const row = value as Record<string, unknown>;

  return (
    isUuid(row.comment_id) &&
    isUuid(row.author_id) &&
    typeof row.author_display_name === "string" &&
    (
      row.author_avatar_url === null ||
      typeof row.author_avatar_url === "string"
    ) &&
    typeof row.body === "string" &&
    Array.isArray(row.image_paths) &&
    row.image_paths.length <= 3 &&
    row.image_paths.every(
      path => typeof path === "string",
    ) &&
    isCursorTimestamp(row.created_at) &&
    isCursorTimestamp(row.updated_at) &&
    (
      row.is_own === null ||
      typeof row.is_own === "boolean"
    )
  );
}

export async function getRecipeComments(
  recipeId: string,
  cursor: unknown = null,
): Promise<RecipeCommentsResult> {
  if (
    !isUuid(recipeId) ||
    (cursor !== null && !isCommentCursor(cursor))
  ) {
    throw new Error("Invalid comment pagination parameters");
  }

  const supabase = await createClient();

  const { data: claimsData } =
    await supabase.auth.getClaims();

  const isAuthenticated = Boolean(
    claimsData?.claims?.sub,
  );

  const { data, error } = await supabase.rpc(
    "get_recipe_comments_page",
    {
      p_recipe_id: recipeId,
      p_before_created_at: cursor?.createdAt ?? null,
      p_before_id: cursor?.id ?? null,
    },
  );

  if (error) {
    console.error("GET COMMENT PAGE ERROR:", error);

    throw new Error(
      "No se pudieron cargar los comentarios.",
    );
  }

  if (!data || typeof data !== "object") {
    throw new Error("Invalid comment page response");
  }

  const page = data as {
    comments: unknown[];
    totalCount: number;
    hasMore: boolean;
    nextCursor: unknown;
  };

  if (
    !Array.isArray(page.comments) ||
    page.comments.length > COMMENT_PAGE_SIZE ||
    !page.comments.every(isCommentRow) ||
    !Number.isSafeInteger(page.totalCount) ||
    page.totalCount < page.comments.length ||
    typeof page.hasMore !== "boolean" ||
    (
      page.hasMore
        ? (
            page.comments.length !== COMMENT_PAGE_SIZE ||
            !isCommentCursor(page.nextCursor) ||
            page.totalCount <= page.comments.length
          )
        : page.nextCursor !== null
    )
  ) {
    throw new Error("Invalid comment page contract");
  }

  const rows = page.comments as RecipeCommentRow[];

  if (
    new Set(rows.map(row => row.comment_id)).size !== rows.length
  ) {
    throw new Error("Duplicate comment identifiers");
  }

  const nextCursor = page.hasMore
    ? page.nextCursor as RecipeCommentCursor
    : null;

  if (nextCursor) {
    const last = rows[rows.length - 1];

    if (
      nextCursor.id !== last.comment_id ||
      nextCursor.createdAt !== last.created_at
    ) {
      throw new Error("Invalid next comment cursor");
    }
  }

  return {
    comments: rows.map(row => ({
      id: row.comment_id,
      authorId: row.author_id,
      authorDisplayName: row.author_display_name,
      authorAvatarUrl: row.author_avatar_url,
      body: row.body,

      images: row.image_paths
        .map(path => {
          const url = buildCommentImageUrl(path);

          return url ? { path, url } : null;
        })
        .filter(
          (image): image is RecipeCommentImage =>
            image !== null,
        ),

      createdAt: row.created_at,
      updatedAt: row.updated_at,
      isOwn: isAuthenticated && row.is_own === true,
    })),

    isAuthenticated,
    totalCount: page.totalCount,
    hasMore: page.hasMore,
    nextCursor,
  };
}

/* =========================================================
   ADD COMMENT
========================================================= */

export async function addRecipeComment(
  recipeId: string,
  body: string,
) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "add_recipe_comment",
    {
      p_recipe_id: recipeId,
      p_body: body,
    },
  );

  if (error) {
    throw error;
  }

  return data as string;
}

/* =========================================================
   RESERVE EDIT IMAGE UPLOAD
   Legacy compatibility
========================================================= */

export async function createRecipeCommentImageUpload(
  commentId: string,
  mimeType: string,
): Promise<RecipeCommentImageUpload> {
  const extension = getImageExtension(mimeType);

  if (!extension) {
    throw new Error("Invalid image type");
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "reserve_recipe_comment_edit_image",
    {
      p_comment_id: commentId,
      p_extension: extension,
    },
  );

  if (error) {
    throw error;
  }

  if (typeof data !== "string" || !data) {
    throw new Error("Invalid edit image reservation");
  }

  return {
    path: data,
  };
}

/* =========================================================
   SET COMMENT IMAGES
========================================================= */

export async function setRecipeCommentImages(
  commentId: string,
  imagePaths: string[],
) {
  const supabase = await createClient();

  const { error } = await supabase.rpc(
    "set_recipe_comment_images",
    {
      p_comment_id: commentId,
      p_image_paths: imagePaths,
    },
  );

  if (error) {
    throw error;
  }
}

/* =========================================================
   UPDATE COMMENT
========================================================= */

export async function updateRecipeComment(
  commentId: string,
  body: string,
) {
  const supabase = await createClient();

  const { error } = await supabase.rpc(
    "update_recipe_comment",
    {
      p_comment_id: commentId,
      p_body: body,
    },
  );

  if (error) {
    throw error;
  }
}

/* =========================================================
   DELETE COMMENT
========================================================= */

export async function deleteRecipeComment(
  commentId: string,
) {
  const supabase = await createClient();

  const { error } = await supabase.rpc(
    "delete_recipe_comment",
    {
      p_comment_id: commentId,
    },
  );

  if (error) {
    throw error;
  }
}

/* =========================================================
   ATOMIC COMMENT UPDATE
   Legacy compatibility
========================================================= */

export async function updateRecipeCommentWithImages(
  commentId: string,
  body: string,
  addedImagePaths: string[],
) {
  const supabase = await createClient();

  const { error } = await supabase.rpc(
    "update_recipe_comment_with_images",
    {
      p_comment_id: commentId,
      p_body: body,
      p_added_image_paths: addedImagePaths,
    },
  );

  if (error) {
    throw error;
  }
}

/* =========================================================
   ATOMIC COMMENT PUBLICATION
========================================================= */

export async function reserveRecipeCommentPublication(
  recipeId: string,
  body: string,
  extensions: string[],
): Promise<{
  commentId: string;
  paths: string[];
}> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "reserve_recipe_comment_publication",
    {
      p_recipe_id: recipeId,
      p_body: body,
      p_extensions: extensions,
    },
  );

  if (error) {
    throw error;
  }

  if (
    !data ||
    typeof data.commentId !== "string" ||
    !Array.isArray(data.paths) ||
    data.paths.length !== extensions.length ||
    data.paths.some(
      (path: unknown) => typeof path !== "string",
    )
  ) {
    throw new Error("Invalid publication reservation");
  }

  return {
    commentId: data.commentId,
    paths: data.paths,
  };
}

export async function finalizeRecipeCommentPublication(
  commentId: string,
): Promise<void> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "finalize_recipe_comment_publication",
    {
      p_comment_id: commentId,
    },
  );

  if (error) {
    throw error;
  }

  if (data !== commentId) {
    throw new Error("Publication could not be confirmed");
  }
}

/* =========================================================
   INDIVIDUAL IMAGE REPLACEMENT RESERVATION
   Phase I.6.1
========================================================= */

export async function reserveRecipeCommentReplacementImage(
  commentId: string,
  mimeType: string,
  expectedPaths: string[],
  removedPaths: string[],
): Promise<RecipeCommentImageUpload> {
  const extension = getImageExtension(mimeType);

  if (!extension) {
    throw new Error("Invalid image type");
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "reserve_recipe_comment_replacement_image",
    {
      p_comment_id: commentId,
      p_extension: extension,
      p_expected_paths: expectedPaths,
      p_removed_paths: removedPaths,
    },
  );

  if (error) {
    throw error;
  }

  if (typeof data !== "string" || !data) {
    throw new Error(
      "Invalid replacement image reservation",
    );
  }

  return {
    path: data,
  };
}

/* =========================================================
   ATOMIC INDIVIDUAL IMAGE EDITING
   Phase I.6.1
========================================================= */

export async function editRecipeCommentImages(
  commentId: string,
  body: string,
  expectedBody: string,
  expectedPaths: string[],
  removedPaths: string[],
  addedPaths: string[],
): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase.rpc(
    "edit_recipe_comment_images",
    {
      p_comment_id: commentId,
      p_body: body,
      p_expected_body: expectedBody,
      p_expected_paths: expectedPaths,
      p_removed_paths: removedPaths,
      p_added_paths: addedPaths,
    },
  );

  if (error) {
    throw error;
  }
}