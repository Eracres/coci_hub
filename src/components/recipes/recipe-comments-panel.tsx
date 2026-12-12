/* eslint-disable @next/next/no-img-element */

"use client";

import { prepareUserPhoto } from "@/lib/images/user-photo-preparation";


import {
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ImagePlus,
  MessageCircle,
  Pencil,
  Send,
  SmilePlus,
  Trash2,
  X,
} from "lucide-react";

import {
  addRecipeCommentAction,
  deleteRecipeCommentAction,
  reserveRecipeCommentPublicationAction,
  finalizeRecipeCommentPublicationAction,
  reserveRecipeCommentReplacementImageAction,
  editRecipeCommentImagesAction,
} from "@/app/(public)/recipes/comment-actions";

import { createClient } from "@/lib/supabase/client";

import {
  getRecipeCommentsPageAction,
} from "@/app/(public)/recipes/comment-pagination-actions";

import type {
  RecipeComment,
  RecipeCommentCursor,
  RecipeCommentsResult,
} from "@/services/recipes/recipe-comment-service";

/* =========================================================
   CONFIGURATION
========================================================= */

const COMMENT_IMAGES_BUCKET = "recipe-comment-images";
const MAX_COMMENT_IMAGES = 3;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const COMMENT_EMOJIS = [
  "😀", "😄", "😂", "🤣", "😍", "🤩", "🤤",
  "😋", "🥰", "😊", "❤️", "🔥", "👏", "👍",
  "👌", "💯", "🎉", "✨", "😮", "😭", "🍕",
  "🍔", "🍰", "🥘", "🍳", "🥗", "🌮",
  "🌶️", "🧄", "🧀",
] as const;

/* =========================================================
   TYPES
========================================================= */

type RecipeCommentsPanelProps = {
  recipeId: string;
  initialPage: RecipeCommentsResult;
};

type SelectedCommentImage = {
  id: string;
  file: File;
  previewUrl: string;
};

type EmojiPickerTarget = "new" | "edit" | null;

/* =========================================================
   HELPERS
========================================================= */

function formatCommentDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Madrid",
  }).format(date);
}

function getInitial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "U";
}

function wasEdited(comment: RecipeComment) {
  return comment.updatedAt !== comment.createdAt;
}

function validateSelectedFiles(
  files: File[],
  availableSlots: number,
): string | null {
  if (files.length > availableSlots) {
    return `Puedes adjuntar un máximo de ${MAX_COMMENT_IMAGES} fotos.`;
  }

  if (
    files.some(
      file => !ALLOWED_IMAGE_TYPES.has(file.type),
    )
  ) {
    return "Las fotos deben ser JPG, PNG o WebP.";
  }

  if (
    files.some(
      file => file.size <= 0 || file.size > MAX_IMAGE_SIZE,
    )
  ) {
    return "Cada foto puede ocupar como máximo 5 MB.";
  }

  return null;
}

async function prepareCommentPhotos(images: SelectedCommentImage[]): Promise<SelectedCommentImage[]> {
  const prepared: SelectedCommentImage[] = [];
  for (const image of images) {
    prepared.push({ ...image, file: await prepareUserPhoto(image.file, "comment") });
  }
  return prepared;
}

function createSelectedImages(
  files: File[],
): SelectedCommentImage[] {
  return files.map(file => ({
    id: crypto.randomUUID(),
    file,
    previewUrl: URL.createObjectURL(file),
  }));
}

/* =========================================================
   COMPONENT
========================================================= */

export function RecipeCommentsPanel({
  recipeId,
  initialPage,
}: RecipeCommentsPanelProps) {
  const router = useRouter();

  const fileInputRef =
    useRef<HTMLInputElement | null>(null);

  const editFileInputRef =
    useRef<HTMLInputElement | null>(null);

  const newCommentTextareaRef =
    useRef<HTMLTextAreaElement | null>(null);

  const editingTextareaRef =
    useRef<HTMLTextAreaElement | null>(null);

  const [isPending, startTransition] = useTransition();

  const [navigation, setNavigation] = useState<{
    base: RecipeCommentsResult;
    page: RecipeCommentsResult;
    cursors: (RecipeCommentCursor | null)[];
  } | null>(null);

  // A fresh server payload invalidates previous page state.
  const activeNavigation =
    navigation?.base === initialPage
      ? navigation
      : null;

  const page =
    activeNavigation?.page ?? initialPage;

  const cursors =
    activeNavigation?.cursors ?? [null];

  const {
    comments,
    isAuthenticated,
    totalCount,
    hasMore,
    nextCursor,
  } = page;

  const [newComment, setNewComment] = useState("");

  const [selectedImages, setSelectedImages] =
    useState<SelectedCommentImage[]>([]);

  const [editingCommentId, setEditingCommentId] =
    useState<string | null>(null);

  const [editingBody, setEditingBody] = useState("");

  const [editingOriginal, setEditingOriginal] =
    useState<RecipeComment | null>(null);

  const [editingRemovedPaths, setEditingRemovedPaths] =
    useState<string[]>([]);

  const [editingSelectedImages, setEditingSelectedImages] =
    useState<SelectedCommentImage[]>([]);

  const [emojiPickerTarget, setEmojiPickerTarget] =
    useState<EmojiPickerTarget>(null);

  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  /* =======================================================
     EDITING IMAGE STATE
  ======================================================= */

  const editingExistingImages =
    editingOriginal?.images ?? [];

  const retainedImageCount =
    editingExistingImages.filter(
      image => !editingRemovedPaths.includes(image.path),
    ).length;

  const editingImageCount =
    retainedImageCount + editingSelectedImages.length;

  /* =======================================================
     CLEAR IMAGE PREVIEWS
  ======================================================= */

  function clearSelectedImages() {
    selectedImages.forEach(image => {
      URL.revokeObjectURL(image.previewUrl);
    });

    setSelectedImages([]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function clearEditingSelectedImages() {
    editingSelectedImages.forEach(image => {
      URL.revokeObjectURL(image.previewUrl);
    });

    setEditingSelectedImages([]);

    if (editFileInputRef.current) {
      editFileInputRef.current.value = "";
    }
  }

  /* =======================================================
     REMOVE NEW IMAGE PREVIEWS
  ======================================================= */

  function removeSelectedImage(imageId: string) {
    const image = selectedImages.find(
      item => item.id === imageId,
    );

    if (image) {
      URL.revokeObjectURL(image.previewUrl);
    }

    setSelectedImages(current =>
      current.filter(item => item.id !== imageId),
    );
  }

  function removeEditingSelectedImage(imageId: string) {
    const image = editingSelectedImages.find(
      item => item.id === imageId,
    );

    if (image) {
      URL.revokeObjectURL(image.previewUrl);
    }

    setEditingSelectedImages(current =>
      current.filter(item => item.id !== imageId),
    );
  }

  /* =======================================================
     REMOVE OR RESTORE EXISTING IMAGES
     Local state only.
     Never delete Storage objects directly.
  ======================================================= */

  function toggleExistingImage(path: string) {
    if (
      isPending ||
      !editingOriginal ||
      !editingOriginal.images.some(
        image => image.path === path,
      )
    ) {
      return;
    }

    setEditingRemovedPaths(current => {
      const isRemoved = current.includes(path);

      if (isRemoved) {
        const currentCount =
          editingOriginal.images.filter(
            image => !current.includes(image.path),
          ).length +
          editingSelectedImages.length;

        if (currentCount >= MAX_COMMENT_IMAGES) {
          return current;
        }

        return current.filter(
          imagePath => imagePath !== path,
        );
      }

      return [...current, path];
    });

    setMessage(null);
  }

  /* =======================================================
     SELECT NEW IMAGES
  ======================================================= */

  function handleSelectImages(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!files.length) {
      return;
    }

    const validationError = validateSelectedFiles(
      files,
      MAX_COMMENT_IMAGES - selectedImages.length,
    );

    if (validationError) {
      setMessage({
        type: "error",
        text: validationError,
      });

      return;
    }

    const newImages = createSelectedImages(files);

    setSelectedImages(current => [
      ...current,
      ...newImages,
    ]);

    setMessage(null);
  }

  function handleSelectEditingImages(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!files.length) {
      return;
    }

    const validationError = validateSelectedFiles(
      files,
      MAX_COMMENT_IMAGES - editingImageCount,
    );

    if (validationError) {
      setMessage({
        type: "error",
        text: validationError,
      });

      return;
    }

    const newImages = createSelectedImages(files);

    setEditingSelectedImages(current => [
      ...current,
      ...newImages,
    ]);

    setMessage(null);
  }

  /* =======================================================
     EMOJI MANAGEMENT
  ======================================================= */

  function insertNewCommentEmoji(emoji: string) {
    const textarea = newCommentTextareaRef.current;

    const selectionStart =
      textarea?.selectionStart ?? newComment.length;

    const selectionEnd =
      textarea?.selectionEnd ?? newComment.length;

    const nextValue =
      newComment.slice(0, selectionStart) +
      emoji +
      newComment.slice(selectionEnd);

    if (nextValue.length > 2000) {
      setMessage({
        type: "error",
        text: "El comentario no puede superar los 2000 caracteres.",
      });

      return;
    }

    setNewComment(nextValue);
    setEmojiPickerTarget(null);

    const nextCursorPosition =
      selectionStart + emoji.length;

    requestAnimationFrame(() => {
      textarea?.focus();

      textarea?.setSelectionRange(
        nextCursorPosition,
        nextCursorPosition,
      );
    });
  }

  function insertEditingEmoji(emoji: string) {
    const textarea = editingTextareaRef.current;

    const selectionStart =
      textarea?.selectionStart ?? editingBody.length;

    const selectionEnd =
      textarea?.selectionEnd ?? editingBody.length;

    const nextValue =
      editingBody.slice(0, selectionStart) +
      emoji +
      editingBody.slice(selectionEnd);

    if (nextValue.length > 2000) {
      setMessage({
        type: "error",
        text: "El comentario no puede superar los 2000 caracteres.",
      });

      return;
    }

    setEditingBody(nextValue);
    setEmojiPickerTarget(null);

    const nextCursorPosition =
      selectionStart + emoji.length;

    requestAnimationFrame(() => {
      textarea?.focus();

      textarea?.setSelectionRange(
        nextCursorPosition,
        nextCursorPosition,
      );
    });
  }

  /* =======================================================
     UPLOAD EDIT IMAGES
  ======================================================= */

  async function uploadCommentImages(
    commentId: string,
    images: SelectedCommentImage[],
    expectedPaths: string[],
    removedPaths: string[],
  ): Promise<string[]> {
    if (!images.length) {
      return [];
    }

    const supabase = createClient();

    const uploadedPaths: string[] = [];

    for (const selectedImage of images) {
      const reservation =
        await reserveRecipeCommentReplacementImageAction(
          commentId,
          selectedImage.file.type,
          expectedPaths,
          removedPaths,
        );

      if (!reservation.success || !reservation.path) {
        throw new Error(reservation.message);
      }

      const { error: uploadError } =
        await supabase.storage
          .from(COMMENT_IMAGES_BUCKET)
          .upload(
            reservation.path,
            selectedImage.file,
            {
              cacheControl: "0",
              contentType: selectedImage.file.type,
              upsert: false,
            },
          );

      if (uploadError) {
        throw uploadError;
      }

      uploadedPaths.push(reservation.path);
    }

    // Never delete files after partial or uncertain uploads.
    // Unconsumed reservations expire and are reconciled.

    return uploadedPaths;
  }

  /* =======================================================
     CREATE COMMENT
  ======================================================= */

  function handlePage(direction: "previous" | "next") {
    if (isPending || editingCommentId !== null) {
      return;
    }

    if (
      (direction === "next" && (!hasMore || !nextCursor)) ||
      (direction === "previous" && cursors.length <= 1)
    ) {
      return;
    }

    const targetCursors =
      direction === "next"
        ? [...cursors, nextCursor]
        : cursors.slice(0, -1);

    setMessage(null);

    startTransition(async () => {
      try {
        let result = await getRecipeCommentsPageAction(
          recipeId,
          targetCursors[targetCursors.length - 1],
        );

        if (!result.success) {
          setMessage({
            type: "error",
            text: result.message,
          });
          return;
        }

        // Deletions or moderation may empty a later page.
        // Return to a fresh first page instead of trapping
        // the visitor on an empty page.
        if (
          result.page.comments.length === 0 &&
          targetCursors.length > 1
        ) {
          result = await getRecipeCommentsPageAction(
            recipeId,
            null,
          );

          if (!result.success) {
            setMessage({
              type: "error",
              text: result.message,
            });
            return;
          }

          setNavigation({
            base: initialPage,
            page: result.page,
            cursors: [null],
          });

          return;
        }

        setNavigation({
          base: initialPage,
          page: result.page,
          cursors: targetCursors,
        });
      } catch {
        setMessage({
          type: "error",
          text: "No se pudieron cargar los comentarios.",
        });
      }
    });
  }

  function handleCreate() {
    if (isPending) {
      return;
    }

    setMessage(null);
    setEmojiPickerTarget(null);

    startTransition(async () => {
      try {
        if (!selectedImages.length) {
          const result = await addRecipeCommentAction(
            recipeId,
            newComment,
          );

          if (!result.success) {
            setMessage({
              type: "error",
              text: result.message,
            });

            return;
          }

          setNewComment("");
          clearSelectedImages();

          setMessage({
            type: "success",
            text: result.message,
          });

          setNavigation(null);
          router.refresh();
          return;
        }

        let preparedImages: SelectedCommentImage[];
        try {
          preparedImages = await prepareCommentPhotos(selectedImages);
        } catch {
          setMessage({ type: "error", text: "No se pudo preparar una fotografía. Comprueba los archivos seleccionados." });
          return;
        }

        const reservation =
          await reserveRecipeCommentPublicationAction(
            recipeId,
            newComment,
            preparedImages.map(
              image => image.file.type,
            ),
          );

        if (
          !reservation.success ||
          !reservation.commentId ||
          !reservation.paths ||
          reservation.paths.length !== preparedImages.length
        ) {
          setMessage({
            type: "error",
            text: reservation.message,
          });

          return;
        }

        const supabase = createClient();

        for (let i = 0; i < preparedImages.length; i++) {
          const file = preparedImages[i].file;

          const { error } = await supabase.storage
            .from(COMMENT_IMAGES_BUCKET)
            .upload(reservation.paths[i], file, {
              cacheControl: "0",
              contentType: file.type,
              upsert: false,
            });

          if (error) {
            throw error;
          }
        }

        const result =
          await finalizeRecipeCommentPublicationAction(
            reservation.commentId,
          );

        if (!result.success) {
          setMessage({
            type: "error",
            text:
              result.reason === "publication_quota"
                ? result.message
                : "No se pudo confirmar la publicación. " +
                  "Comprueba los comentarios antes de volver a intentarlo.",
          });

          setNavigation(null);
          router.refresh();
          return;
        }

        setNewComment("");
        clearSelectedImages();

        setMessage({
          type: "success",
          text: result.message,
        });

        setNavigation(null);
        router.refresh();
      } catch (error) {
        console.error(
          "ATOMIC COMMENT PUBLICATION ERROR:",
          error,
        );

        setMessage({
          type: "error",
          text:
            "No se pudo confirmar la publicación. " +
            "Comprueba los comentarios antes de volver a intentarlo.",
        });

        setNavigation(null);
        router.refresh();
      }
    });
  }

  /* =======================================================
     START AND CANCEL EDITING
  ======================================================= */

  function startEditing(comment: RecipeComment) {
    if (isPending || !comment.isOwn) {
      return;
    }

    setMessage(null);
    setEmojiPickerTarget(null);

    clearEditingSelectedImages();

    // Preserve the original server snapshot.

    setEditingOriginal({
      ...comment,
      images: comment.images.map(
        image => ({ ...image }),
      ),
    });

    setEditingRemovedPaths([]);
    setEditingCommentId(comment.id);
    setEditingBody(comment.body);
  }

  function cancelEditing() {
    setEditingOriginal(null);
    setEditingRemovedPaths([]);
    setEditingCommentId(null);
    setEditingBody("");
    setEmojiPickerTarget(null);

    clearEditingSelectedImages();
  }

  /* =======================================================
     ATOMIC COMMENT UPDATE
  ======================================================= */

  function handleUpdate(comment: RecipeComment) {
    if (
      isPending ||
      !editingOriginal ||
      editingOriginal.id !== comment.id ||
      !comment.isOwn
    ) {
      return;
    }

    const expectedBody = editingOriginal.body;

    const expectedPaths =
      editingOriginal.images.map(
        image => image.path,
      );

    const removedPaths = [...editingRemovedPaths];

    const finalImageCount =
      expectedPaths.length -
      removedPaths.length +
      editingSelectedImages.length;

    if (finalImageCount > MAX_COMMENT_IMAGES) {
      setMessage({
        type: "error",
        text: "Puedes adjuntar un máximo de 3 fotos.",
      });

      return;
    }

    setMessage(null);
    setEmojiPickerTarget(null);

    startTransition(async () => {
      try {
        let preparedImages: SelectedCommentImage[];
        try {
          preparedImages = await prepareCommentPhotos(editingSelectedImages);
        } catch {
          setMessage({ type: "error", text: "No se pudo preparar una fotografía. Comprueba los archivos seleccionados." });
          return;
        }

        const uploadedPaths = await uploadCommentImages(
          comment.id,
          preparedImages,
          expectedPaths,
          removedPaths,
        );

        const result =
          await editRecipeCommentImagesAction(
            comment.id,
            editingBody,
            expectedBody,
            expectedPaths,
            removedPaths,
            uploadedPaths,
          );

        if (!result.success) {
          // The database remains authoritative.
          // Never directly delete uploaded objects.

          cancelEditing();

          setMessage({
            type: "error",
            text: result.message,
          });

          setNavigation(null);
          router.refresh();
          return;
        }

        cancelEditing();

        setMessage({
          type: "success",
          text: result.message,
        });

        setNavigation(null);
        router.refresh();
      } catch (error) {
        console.error(
          "UPDATE RECIPE COMMENT WITH IMAGES ERROR:",
          error,
        );

        cancelEditing();

        setMessage({
          type: "error",
          text:
            "No se pudo confirmar la actualización. " +
            "Comprueba el comentario antes de volver a intentarlo.",
        });

        setNavigation(null);
        router.refresh();
      }
    });
  }

  /* =======================================================
     DELETE COMMENT
  ======================================================= */

  function handleDelete(commentId: string) {
    if (isPending) {
      return;
    }

    const confirmed = window.confirm(
      "¿Quieres eliminar este comentario?",
    );

    if (!confirmed) {
      return;
    }

    setMessage(null);
    setEmojiPickerTarget(null);

    startTransition(async () => {
      // PostgreSQL deletes the comment and queues its images.

      const result =
        await deleteRecipeCommentAction(commentId);

      if (!result.success) {
        setMessage({
          type: "error",
          text: result.message,
        });

        return;
      }

      if (editingCommentId === commentId) {
        cancelEditing();
      }

      setMessage({
        type: "success",
        text: result.message,
      });

      setNavigation(null);
      router.refresh();
    });
  }

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <section className="mt-16 border-t border-border pt-12">

      {/* COMMUNITY HEADER */}

      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
          <MessageCircle
            className="size-5"
            aria-hidden="true"
          />
        </span>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
            Comunidad
          </p>

          <h2 className="mt-1 font-serif text-3xl font-bold text-foreground">
            Comentarios
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            {totalCount === 0
              ? "Todavía no hay comentarios."
              : totalCount === 1
                ? "1 comentario"
                : `${totalCount} comentarios`}
          </p>
        </div>
      </div>

      {/* NEW COMMENT */}

      {isAuthenticated ? (
        <div className="mt-8 rounded-3xl border border-border bg-surface p-5 shadow-sm md:p-6">

          <label
            htmlFor="recipe-comment"
            className="font-semibold text-foreground"
          >
            ¿Qué te ha parecido esta receta?
          </label>

          <textarea
            ref={newCommentTextareaRef}
            id="recipe-comment"
            value={newComment}
            maxLength={2000}
            disabled={isPending}
            onChange={event =>
              setNewComment(event.target.value)
            }
            placeholder="Comparte tu opinión, algún consejo o cómo te ha quedado..."
            className="mt-4 min-h-28 w-full resize-y rounded-2xl border border-border bg-page px-4 py-3 text-sm leading-6 text-foreground outline-none transition placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:cursor-wait disabled:opacity-60"
          />

          {/* NEW COMMENT IMAGE PREVIEWS */}

          {selectedImages.length > 0 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {selectedImages.map(image => (
                <div
                  key={image.id}
                  className="group relative overflow-hidden rounded-2xl border border-border bg-page-muted"
                >
                  <img
                    src={image.previewUrl}
                    alt="Vista previa de la foto seleccionada"
                    className="aspect-square w-full object-cover"
                  />

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      removeSelectedImage(image.id)
                    }
                    aria-label="Quitar foto"
                    className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black disabled:opacity-50"
                  >
                    <X
                      className="size-4"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* NEW COMMENT TOOLS */}

          <div className="mt-4 flex flex-wrap items-center gap-3">

            <button
              type="button"
              disabled={isPending}
              aria-expanded={emojiPickerTarget === "new"}
              onClick={() =>
                setEmojiPickerTarget(current =>
                  current === "new" ? null : "new",
                )
              }
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-muted-foreground transition hover:bg-page-muted hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
            >
              <SmilePlus
                className="size-4"
                aria-hidden="true"
              />

              Emoji
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={
                isPending ||
                selectedImages.length >= MAX_COMMENT_IMAGES
              }
              onChange={handleSelectImages}
              className="sr-only"
              tabIndex={-1}
              aria-label="Adjuntar fotografías al comentario"
            />

            <button
              type="button"
              disabled={
                isPending ||
                selectedImages.length >= MAX_COMMENT_IMAGES
              }
              onClick={() =>
                fileInputRef.current?.click()
              }
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-muted-foreground transition hover:bg-page-muted hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ImagePlus
                className="size-4"
                aria-hidden="true"
              />

              {selectedImages.length === 0
                ? "Añadir fotos"
                : `Añadir fotos (${selectedImages.length}/${MAX_COMMENT_IMAGES})`}
            </button>

            <span className="text-xs text-muted-foreground">
              JPG, PNG o WebP · máximo 5 MB por foto
            </span>
          </div>

          {/* NEW COMMENT EMOJIS */}

          {emojiPickerTarget === "new" && (
            <div className="mt-3 max-w-md rounded-2xl border border-border bg-page p-3 shadow-sm">
              <p className="mb-2 text-xs font-semibold text-muted-foreground">
                Añadir emoji
              </p>

              <div className="flex flex-wrap gap-1">
                {COMMENT_EMOJIS.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    disabled={isPending}
                    aria-label={`Añadir emoji ${emoji}`}
                    onClick={() =>
                      insertNewCommentEmoji(emoji)
                    }
                    className="flex size-9 items-center justify-center rounded-lg text-xl transition hover:bg-brand/10 hover:scale-110 disabled:opacity-50"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">
              {newComment.length}/2000
            </span>

            <button
              type="button"
              disabled={
                isPending ||
                newComment.trim().length === 0
              }
              onClick={handleCreate}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-inverse transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send
                className="size-4"
                aria-hidden="true"
              />

              {isPending
                ? "Publicando..."
                : "Publicar comentario"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-border bg-page-muted/50 px-5 py-4 text-sm text-muted-foreground">
          <Link
            href="/login"
            className="font-semibold text-brand transition hover:text-brand-hover"
          >
            Inicia sesión
          </Link>{" "}
          para participar en los comentarios.
        </div>
      )}

      {/* STATUS MESSAGE */}

      {message && (
        <p
          role="status"
          className={
            message.type === "success"
              ? "mt-4 text-sm font-medium text-secondary-hover"
              : "mt-4 text-sm font-medium text-red-600"
          }
        >
          {message.text}
        </p>
      )}

      {/* COMMENT LIST */}

      {comments.length > 0 ? (
        <div className="mt-8 space-y-4">

          {comments.map(comment => {
            const isEditing =
              editingCommentId === comment.id;

            return (
              <article
                key={comment.id}
                className="rounded-3xl border border-border bg-surface p-5 shadow-sm md:p-6"
              >
                <div className="flex gap-4">

                  {/* AUTHOR AVATAR */}

                  {comment.authorAvatarUrl ? (
                    <img
                      src={comment.authorAvatarUrl}
                      alt=""
                      className="size-11 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand/10 font-semibold text-brand">
                      {getInitial(comment.authorDisplayName)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">

                    {/* AUTHOR AND CONTROLS */}

                    <div className="flex flex-wrap items-start justify-between gap-3">

                      <div>
                        <p className="font-semibold text-foreground">
                          {comment.authorDisplayName}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatCommentDate(comment.createdAt)}

                          {wasEdited(comment)
                            ? " · Editado"
                            : ""}
                        </p>
                      </div>

                      {comment.isOwn && !isEditing && (
                        <div className="flex items-center gap-1">

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              startEditing(comment)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-page-muted hover:text-brand disabled:opacity-50"
                          >
                            <Pencil
                              className="size-3.5"
                              aria-hidden="true"
                            />

                            Editar
                          </button>

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              handleDelete(comment.id)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2
                              className="size-3.5"
                              aria-hidden="true"
                            />

                            Eliminar
                          </button>

                        </div>
                      )}
                    </div>

                    {/* EDIT COMMENT */}

                    {isEditing ? (
                      <div className="mt-4">

                        <textarea
                          ref={editingTextareaRef}
                          aria-label="Editar comentario"
                          value={editingBody}
                          maxLength={2000}
                          disabled={isPending}
                          onChange={event =>
                            setEditingBody(event.target.value)
                          }
                          className="min-h-24 w-full resize-y rounded-2xl border border-border bg-page px-4 py-3 text-sm leading-6 text-foreground outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:cursor-wait disabled:opacity-60"
                        />

                        {/* EDITING IMAGE MANAGEMENT */}

                        {(editingExistingImages.length > 0 ||
                          editingSelectedImages.length > 0) && (
                          <div className="mt-4">

                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-foreground">
                                Fotografías adjuntas
                              </p>

                              <span className="text-xs font-semibold text-muted-foreground">
                                {editingImageCount}/{MAX_COMMENT_IMAGES}
                              </span>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-3">

                              {/* EXISTING IMAGES */}

                              {editingExistingImages.map(image => {
                                const isRemoved =
                                  editingRemovedPaths.includes(
                                    image.path,
                                  );

                                return (
                                  <div
                                    key={image.path}
                                    className={`relative overflow-hidden rounded-2xl border bg-page-muted transition ${
                                      isRemoved
                                        ? "border-red-300"
                                        : "border-border"
                                    }`}
                                  >
                                    <img
                                      src={image.url}
                                      alt={`Foto actual compartida por ${comment.authorDisplayName}`}
                                      className={`aspect-square w-full object-cover transition ${
                                        isRemoved
                                          ? "opacity-30 grayscale"
                                          : ""
                                      }`}
                                    />

                                    <span
                                      className={`absolute bottom-2 left-2 rounded-full px-2 py-1 text-[11px] font-semibold text-white ${
                                        isRemoved
                                          ? "bg-red-600"
                                          : "bg-black/70"
                                      }`}
                                    >
                                      {isRemoved
                                        ? "Se retirará"
                                        : "Actual"}
                                    </span>

                                    {/* REMOVE AND RESTORE BUTTON */}

                                    <button
                                      type="button"
                                      disabled={
                                        isPending ||
                                        (
                                          isRemoved &&
                                          editingImageCount >=
                                            MAX_COMMENT_IMAGES
                                        )
                                      }
                                      onClick={() =>
                                        toggleExistingImage(
                                          image.path,
                                        )
                                      }
                                      aria-label={
                                        isRemoved
                                          ? "Restaurar foto"
                                          : "Quitar foto existente"
                                      }
                                      aria-pressed={isRemoved}
                                      title={
                                        isRemoved &&
                                        editingImageCount >=
                                          MAX_COMMENT_IMAGES
                                          ? "Quita otra foto para poder restaurarla"
                                          : isRemoved
                                            ? "Restaurar fotografía"
                                            : "Retirar fotografía al guardar"
                                      }
                                      className={`absolute right-2 top-2 z-10 inline-flex min-h-8 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                        isRemoved
                                          ? "bg-black/80 hover:bg-black"
                                          : "bg-red-600 hover:bg-red-700"
                                      }`}
                                    >
                                      {isRemoved ? (
                                        "Restaurar"
                                      ) : (
                                        <>
                                          <X
                                            className="size-3.5"
                                            aria-hidden="true"
                                          />

                                          Quitar
                                        </>
                                      )}
                                    </button>
                                  </div>
                                );
                              })}

                              {/* NEW IMAGES */}

                              {editingSelectedImages.map(image => (
                                <div
                                  key={image.id}
                                  className="group relative overflow-hidden rounded-2xl border border-brand/30 bg-page-muted"
                                >
                                  <img
                                    src={image.previewUrl}
                                    alt="Vista previa de la nueva foto"
                                    className="aspect-square w-full object-cover"
                                  />

                                  <span className="absolute bottom-2 left-2 rounded-full bg-brand px-2 py-1 text-[11px] font-semibold text-inverse">
                                    Nueva
                                  </span>

                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() =>
                                      removeEditingSelectedImage(
                                        image.id,
                                      )
                                    }
                                    aria-label="Quitar nueva foto"
                                    className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black disabled:opacity-50"
                                  >
                                    <X
                                      className="size-4"
                                      aria-hidden="true"
                                    />
                                  </button>
                                </div>
                              ))}
                            </div>

                            {/* PENDING REMOVALS MESSAGE */}

                            {editingRemovedPaths.length > 0 && (
                              <div
                                role="status"
                                className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs leading-5 text-red-700"
                              >
                                {editingRemovedPaths.length === 1
                                  ? "Una fotografía se retirará al guardar los cambios."
                                  : `${editingRemovedPaths.length} fotografías se retirarán al guardar los cambios.`}

                                {" "}Puedes restaurarlas o cancelar la edición.
                              </div>
                            )}

                          </div>
                        )}

                        {/* EDITING TOOLS */}

                        <div className="mt-4 flex flex-wrap items-center gap-2">

                          <button
                            type="button"
                            disabled={isPending}
                            aria-expanded={
                              emojiPickerTarget === "edit"
                            }
                            onClick={() =>
                              setEmojiPickerTarget(current =>
                                current === "edit"
                                  ? null
                                  : "edit",
                              )
                            }
                            className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-muted-foreground transition hover:bg-page-muted hover:text-brand disabled:opacity-50"
                          >
                            <SmilePlus
                              className="size-3.5"
                              aria-hidden="true"
                            />

                            Emoji
                          </button>

                          <input
                            ref={editFileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            disabled={
                              isPending ||
                              editingImageCount >=
                                MAX_COMMENT_IMAGES
                            }
                            onChange={handleSelectEditingImages}
                            className="sr-only"
                            tabIndex={-1}
                            aria-label="Adjuntar fotografías al comentario editado"
                          />

                          <button
                            type="button"
                            disabled={
                              isPending ||
                              editingImageCount >=
                                MAX_COMMENT_IMAGES
                            }
                            onClick={() =>
                              editFileInputRef.current?.click()
                            }
                            className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-muted-foreground transition hover:bg-page-muted hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <ImagePlus
                              className="size-3.5"
                              aria-hidden="true"
                            />

                            {editingImageCount === 0
                              ? "Añadir fotos"
                              : `Añadir fotos (${editingImageCount}/${MAX_COMMENT_IMAGES})`}
                          </button>

                          <span className="text-xs text-muted-foreground">
                            JPG, PNG o WebP · máximo 5 MB por foto
                          </span>
                        </div>

                        {/* EDITING EMOJIS */}

                        {emojiPickerTarget === "edit" && (
                          <div className="mt-3 max-w-md rounded-2xl border border-border bg-page p-3 shadow-sm">
                            <p className="mb-2 text-xs font-semibold text-muted-foreground">
                              Añadir emoji
                            </p>

                            <div className="flex flex-wrap gap-1">
                              {COMMENT_EMOJIS.map(emoji => (
                                <button
                                  key={emoji}
                                  type="button"
                                  disabled={isPending}
                                  aria-label={`Añadir emoji ${emoji}`}
                                  onClick={() =>
                                    insertEditingEmoji(emoji)
                                  }
                                  className="flex size-9 items-center justify-center rounded-lg text-xl transition hover:bg-brand/10 hover:scale-110 disabled:opacity-50"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* CANCEL AND SAVE */}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">

                          <span className="text-xs text-muted-foreground">
                            {editingBody.length}/2000
                          </span>

                          <div className="flex flex-wrap gap-2">

                            <button
                              type="button"
                              disabled={isPending}
                              onClick={cancelEditing}
                              className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-muted-foreground transition hover:bg-page-muted disabled:opacity-50"
                            >
                              <X
                                className="size-3.5"
                                aria-hidden="true"
                              />

                              Cancelar
                            </button>

                            <button
                              type="button"
                              disabled={
                                isPending ||
                                editingBody.trim().length === 0 ||
                                editingImageCount > MAX_COMMENT_IMAGES
                              }
                              onClick={() =>
                                handleUpdate(comment)
                              }
                              className="inline-flex min-h-9 items-center gap-2 rounded-xl bg-brand px-3 text-xs font-semibold text-inverse transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Guardar cambios
                            </button>

                          </div>
                        </div>

                      </div>
                    ) : (
                      <>
                        {/* NORMAL COMMENT VIEW */}

                        <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted-foreground">
                          {comment.body}
                        </p>

                        {comment.images.length > 0 && (
                          <div
                            className={
                              comment.images.length === 1
                                ? "mt-4 max-w-xl"
                                : "mt-4 grid max-w-2xl gap-3 sm:grid-cols-2"
                            }
                          >
                            {comment.images.map(image => (
                              <a
                                key={image.path}
                                href={image.url}
                                target="_blank"
                                rel="noreferrer"
                                className="block overflow-hidden rounded-2xl border border-border bg-page-muted"
                              >
                                <img
                                  src={image.url}
                                  loading="lazy"
                                  alt={`Foto compartida por ${comment.authorDisplayName}`}
                                  className="max-h-[28rem] w-full object-cover transition duration-200 hover:scale-[1.01]"
                                />
                              </a>
                            ))}
                          </div>
                        )}
                      </>
                    )}

                  </div>
                </div>
              </article>
            );
          })}

        </div>
      ) : (
        <div className="mt-8 rounded-3xl border border-dashed border-border bg-page-muted/30 px-6 py-10 text-center">

          <MessageCircle
            className="mx-auto size-7 text-muted-foreground"
            aria-hidden="true"
          />

          <p className="mt-3 font-semibold text-foreground">
            Sé el primero en comentar
          </p>

          <p className="mt-2 text-sm text-muted-foreground">
            Comparte tu experiencia con esta receta.
          </p>
        </div>
      )}


      {/* COMMENT PAGINATION */}

      {(hasMore || cursors.length > 1) && (
        <nav
          aria-label="Paginación de comentarios"
          className="mt-6 flex flex-wrap items-center justify-between gap-3"
        >
          <button
            type="button"
            disabled={
              isPending ||
              editingCommentId !== null ||
              cursors.length <= 1
            }
            onClick={() => handlePage("previous")}
            className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground transition hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
          >
            Anterior
          </button>

          <span
            aria-live="polite"
            className="text-sm text-muted-foreground"
          >
            {isPending
              ? "Cargando..."
              : `Página ${cursors.length}`}
          </span>

          <button
            type="button"
            disabled={
              isPending ||
              editingCommentId !== null ||
              !hasMore
            }
            onClick={() => handlePage("next")}
            className="rounded-xl border border-brand/20 bg-brand/5 px-4 py-2 text-sm font-semibold text-brand transition hover:bg-brand/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Siguiente
          </button>
        </nav>
      )}

    </section>
  );
}
