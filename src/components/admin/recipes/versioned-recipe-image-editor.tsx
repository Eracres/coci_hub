"use client";

import { prepareUserPhoto } from "@/lib/images/user-photo-preparation";


import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";

import {
  Accessibility,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImageIcon,
  Loader2,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import Link from "next/link";

import { useRouter } from "next/navigation";

import {
  communityRecipeImageSchema,
} from "@/schemas/community-recipe-image-schema";

import {
  buildRecipeImageUrl,
} from "@/lib/recipes/recipe-image-delivery";

import {
  isRecipeImageRevision,
  type RecipeImageSnapshot,
} from "@/lib/recipes/versioned-image-workflow";

import {
  saveAdminRecipeImageVersionedAction,
  detachAdminRecipeImageVersionedAction,
  type AdminImageActionResult,
  type AdminEditableRecipeStatus,
} from "@/app/admin/recipes/[id]/edit/versioned-image-actions";

/* =========================================================
   TYPES AND CONSTANTS
========================================================= */

type Props = {
  initialSnapshot: RecipeImageSnapshot;
  status: AdminEditableRecipeStatus;
};

type SelectedImage = {
  file: File;
  url: string;
  width: number;
  height: number;
};

type Feedback = {
  type: "success" | "error" | "info";
  message: string;
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function readDimensions(
  url: string,
): Promise<{
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();

    image.onload = () => {
      if (
        image.naturalWidth <= 0 ||
        image.naturalHeight <= 0
      ) {
        reject(
          new Error("Invalid dimensions"),
        );
        return;
      }

      resolve({
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
    };

    image.onerror = () => {
      reject(
        new Error("Invalid image"),
      );
    };

    image.src = url;
  });
}

/* =========================================================
   COMPONENT
========================================================= */

export function VersionedRecipeImageEditor({
  initialSnapshot,
  status,
}: Props) {
  const router = useRouter();

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const operationLock = useRef(false);

  const selectedUrlRef =
    useRef<string | null>(null);

  const mounted = useRef(true);

  const allowNavigation = useRef(false);

  // Retain the revision actually opened by the administrator.
  // Never silently adopt a newer server revision.

  const [snapshot, setSnapshot] =
    useState(initialSnapshot);

  const [imageAlt, setImageAlt] =
    useState(initialSnapshot.imageAlt ?? "");

  const [selected, setSelected] =
    useState<SelectedImage | null>(null);

  const [busy, setBusy] =
    useState<"reading" | "saving" | "deleting" | null>(
      null,
    );

  const [reloadRequired, setReloadRequired] =
    useState(false);

  const [confirmDelete, setConfirmDelete] =
    useState(false);

  const [feedback, setFeedback] =
    useState<Feedback | null>(null);

  const [previewMode, setPreviewMode] =
    useState<"catalog" | "recipe">(
      "recipe",
    );

  const savedUrl =
    buildRecipeImageUrl(snapshot.imagePath);

  const previewUrl =
    selected?.url ?? savedUrl;

  const validation =
    communityRecipeImageSchema.safeParse({
      imageAlt,
    });

  const isDirty =
    selected !== null ||
    imageAlt.trim() !==
      (snapshot.imageAlt ?? "").trim();

  const mutationBlocked =
    reloadRequired ||
    !isRecipeImageRevision(snapshot.revision);

  const disabled =
    busy !== null || mutationBlocked;

  const hasSavedImage =
    snapshot.imagePath !== null;

  const canSave =
    !disabled &&
    isDirty &&
    validation.success &&
    Boolean(selected || savedUrl);

  const canContinue =
    !disabled &&
    Boolean(savedUrl) &&
    validation.success &&
    !isDirty;

  const previousStepHref =
    `/admin/recipes/${snapshot.recipeId}/edit?step=times`;

  const nextStepHref =
    `/admin/recipes/${snapshot.recipeId}/edit?step=additional`;

  /* =======================================================
     RESOURCE CLEANUP
  ======================================================= */

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;

      if (selectedUrlRef.current) {
        URL.revokeObjectURL(
          selectedUrlRef.current,
        );
      }
    };
  }, []);

  /* =======================================================
     UNSAVED CHANGES PROTECTION
  ======================================================= */

  useEffect(() => {
    if (!isDirty && !busy) {
      return;
    }

    function beforeUnload(
      event: BeforeUnloadEvent,
    ) {
      if (allowNavigation.current) {
        return;
      }

      event.preventDefault();
      event.returnValue = "";
    }

    function guardLink(event: MouseEvent) {
      if (
        allowNavigation.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      ) {
        return;
      }

      const target = event.target;

      const link =
        target instanceof Element
          ? target.closest("a[href]")
          : null;

      if (
        !(link instanceof HTMLAnchorElement) ||
        link.target === "_blank" ||
        link.hasAttribute("download")
      ) {
        return;
      }

      const destination = new URL(
        link.href,
        window.location.href,
      );

      if (
        destination.pathname ===
          window.location.pathname &&
        destination.search ===
          window.location.search &&
        destination.origin ===
          window.location.origin
      ) {
        return;
      }

      if (
        operationLock.current ||
        !window.confirm(
          "Hay cambios de imagen sin guardar. ¿Quieres salir?",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener(
      "beforeunload",
      beforeUnload,
    );

    document.addEventListener(
      "click",
      guardLink,
      true,
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        beforeUnload,
      );

      document.removeEventListener(
        "click",
        guardLink,
        true,
      );
    };
  }, [isDirty, busy]);

  /* =======================================================
     FILE SELECTION
  ======================================================= */

  function clearSelection() {
    if (selectedUrlRef.current) {
      URL.revokeObjectURL(
        selectedUrlRef.current,
      );

      selectedUrlRef.current = null;
    }

    setSelected(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function selectFile(
    file: File | null,
  ) {
    if (
      !file ||
      disabled ||
      operationLock.current
    ) {
      return;
    }

    setFeedback(null);
    setConfirmDelete(false);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFeedback({
        type: "error",
        message:
          "Utiliza una fotografía JPEG, PNG o WebP.",
      });
      return;
    }

    if (
      file.size <= 0 ||
      file.size > MAX_IMAGE_SIZE
    ) {
      setFeedback({
        type: "error",
        message:
          "La fotografía debe contener datos y no superar los 5 MB.",
      });
      return;
    }

    operationLock.current = true;
    setBusy("reading");

    let objectUrl: string | null = null;

    try {
      file = await prepareUserPhoto(file, "recipe");
      if (!mounted.current) return;
      objectUrl = URL.createObjectURL(file);
      const dimensions =
        await readDimensions(objectUrl);

      if (!mounted.current) {
        URL.revokeObjectURL(objectUrl);
        return;
      }

      if (selectedUrlRef.current) {
        URL.revokeObjectURL(
          selectedUrlRef.current,
        );
      }

      selectedUrlRef.current =
        objectUrl;

      setSelected({
        file,
        url: objectUrl,
        ...dimensions,
      });
    } catch {
      if (objectUrl) URL.revokeObjectURL(objectUrl);

      if (mounted.current) {
        setFeedback({
          type: "error",
          message:
            "No se pudo abrir la fotografía. Comprueba que el archivo no esté dañado.",
        });
      }
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setBusy(null);
      }
    }
  }

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file =
      event.target.files?.[0] ?? null;

    event.target.value = "";

    void selectFile(file);
  }

  function handleDrop(
    event: DragEvent<HTMLElement>,
  ) {
    event.preventDefault();

    if (disabled) {
      return;
    }

    if (
      event.dataTransfer.files.length !== 1
    ) {
      setFeedback({
        type: "error",
        message:
          "Selecciona una única fotografía principal.",
      });
      return;
    }

    void selectFile(
      event.dataTransfer.files[0],
    );
  }

  /* =======================================================
     FAILURE HANDLING
  ======================================================= */

  function handleFailure(
    result: Extract<
      AdminImageActionResult,
      { success: false }
    >,
  ) {
    if (
      result.code === "conflict" ||
      result.code === "uncertain" ||
      result.code === "upload_failed"
    ) {
      setReloadRequired(true);
      setConfirmDelete(false);
    }

    setFeedback({
      type: "error",
      message:
        result.fieldErrors?.imageAlt?.[0] ??
        result.message,
    });
  }

  /* =======================================================
     SAVE IMAGE / ALT
  ======================================================= */

  async function handleSave(
    advance = false,
  ) {
    if (
      !canSave ||
      operationLock.current ||
      !validation.success
    ) {
      return;
    }

    operationLock.current = true;

    setBusy("saving");
    setFeedback(null);
    setConfirmDelete(false);

    try {
      const formData = new FormData();

      formData.set(
        "imageAlt",
        validation.data.imageAlt,
      );

      if (selected) {
        formData.set(
          "file",
          selected.file,
        );
      }

      const result =
        await saveAdminRecipeImageVersionedAction(
          snapshot.recipeId,
          snapshot.revision,
          formData,
        );

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        handleFailure(result);
        return;
      }

      if (
        !buildRecipeImageUrl(
          result.snapshot.imagePath,
        )
      ) {
        setReloadRequired(true);

        setFeedback({
          type: "error",
          message:
            "No se pudo confirmar la imagen guardada. Recarga la receta.",
        });

        return;
      }

      setSnapshot(result.snapshot);

      setImageAlt(
        result.snapshot.imageAlt ?? "",
      );

      clearSelection();

      setFeedback({
        type: "success",
        message: result.message,
      });

      if (advance) {
        allowNavigation.current = true;
        router.push(nextStepHref);
      } else {
        router.refresh();
      }
    } catch {
      setReloadRequired(true);

      setFeedback({
        type: "error",
        message:
          "No se pudo confirmar el guardado. Recarga la receta antes de volver a intentarlo.",
      });
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setBusy(null);
      }
    }
  }

  /* =======================================================
     DETACH IMAGE
  ======================================================= */

  async function handleDetach() {
    if (
      disabled ||
      !hasSavedImage ||
      status === "published" ||
      selected ||
      operationLock.current
    ) {
      return;
    }

    operationLock.current = true;

    setBusy("deleting");
    setFeedback(null);

    try {
      const result =
        await detachAdminRecipeImageVersionedAction(
          snapshot.recipeId,
          snapshot.revision,
        );

      if (!mounted.current) {
        return;
      }

      if (!result.success) {
        handleFailure(result);
        return;
      }

      if (
        result.snapshot.imagePath !== null ||
        result.snapshot.imageAlt !== null
      ) {
        setReloadRequired(true);

        setFeedback({
          type: "error",
          message:
            "No se pudo verificar la retirada de la imagen.",
        });

        return;
      }

      setSnapshot(result.snapshot);
      setImageAlt("");

      clearSelection();

      setConfirmDelete(false);

      setFeedback({
        type: "success",
        message:
          "Imagen retirada correctamente. La limpieza de Storage se realizará de forma diferida.",
      });

      router.refresh();
    } catch {
      setReloadRequired(true);
      setConfirmDelete(false);

      setFeedback({
        type: "error",
        message:
          "No se pudo confirmar la retirada. Recarga la receta.",
      });
    } finally {
      operationLock.current = false;

      if (mounted.current) {
        setBusy(null);
      }
    }
  }

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">

      {/* HEADER */}

      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
          Paso 7 de 10
        </p>

        <h2 className="mt-2 font-serif text-2xl font-semibold">
          Imagen principal
        </h2>

        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Gestiona la fotografía principal y su texto alternativo.
          Los cambios utilizan el sistema seguro de imágenes versionadas de CociHub.
        </p>
      </header>

      {/* FILE INPUT */}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={handleFileChange}
        className="sr-only"
        tabIndex={-1}
      />

      {/* PREVIEW */}

      <div
        className="mt-6 overflow-hidden rounded-2xl border border-border bg-page-muted/30"
        onDragOver={(event) => {
          event.preventDefault();

          event.dataTransfer.dropEffect =
            disabled ? "none" : "copy";
        }}
        onDrop={handleDrop}
      >
        {previewUrl ? (
          <div className="relative">

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={
                imageAlt.trim() ||
                "Vista previa de la receta"
              }
              className={
                previewMode === "catalog"
                  ? "aspect-[4/3] w-full object-cover"
                  : "aspect-video w-full object-cover"
              }
            />

            {selected && (
              <span className="absolute left-4 top-4 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold shadow-sm">
                Nueva imagen sin guardar
              </span>
            )}

          </div>
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
            <ImageIcon
              className="size-12 text-brand"
              aria-hidden="true"
            />

            <p className="font-semibold">
              Todavía no hay ninguna imagen
            </p>

            <p className="text-sm text-muted-foreground">
              Arrastra o selecciona una fotografía.
            </p>
          </div>
        )}
      </div>

      {/* PREVIEW MODE */}

      {previewUrl && (
        <div className="mt-3 flex flex-wrap gap-2">
          {(["catalog", "recipe"] as const).map(
            (mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={previewMode === mode}
                onClick={() => setPreviewMode(mode)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  previewMode === mode
                    ? "border-brand text-brand"
                    : "border-border text-muted-foreground"
                }`}
              >
                {mode === "catalog"
                  ? "Catálogo · 4:3"
                  : "Ficha · 16:9"}
              </button>
            ),
          )}
        </div>
      )}

      {/* FILE SELECTION */}

      <div className="mt-5 rounded-xl border border-dashed border-border p-4">
        <p className="text-sm font-semibold">
          Fotografía de la receta
        </p>

        <p className="mt-1 text-xs text-muted-foreground">
          JPEG, PNG o WebP · Máximo 5 MB
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            <Upload className="size-4" />

            {hasSavedImage || selected
              ? "Elegir otra imagen"
              : "Seleccionar imagen"}
          </button>

          {selected && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                clearSelection();

                setFeedback({
                  type: "info",
                  message:
                    "Selección descartada. La imagen guardada no ha cambiado.",
                });
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              <X className="size-4" />

              Descartar selección
            </button>
          )}
        </div>

        {selected && (
          <div className="mt-4 rounded-lg bg-page-muted/30 p-3 text-sm">
            <p className="break-all font-medium">
              {selected.file.name}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              {(selected.file.size / 1024 / 1024).toFixed(2)} MB
              {" · "}
              {selected.width} × {selected.height} px
            </p>

            <p className="mt-2 text-xs">
              {selected.width >= 1600 &&
              selected.height >= 900
                ? "Resolución recomendada."
                : "Recomendamos una resolución de al menos 1600 × 900 píxeles."}
            </p>
          </div>
        )}
      </div>

      {/* ALTERNATIVE TEXT */}

      <div className="mt-6 rounded-xl border border-border p-4">
        <div className="flex items-center gap-2">
          <Accessibility className="size-5 text-brand" />

          <h3 className="font-serif text-lg font-semibold">
            Texto alternativo
          </h3>
        </div>

        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          Describe lo que aparece en la fotografía para mejorar
          la accesibilidad de la receta.
        </p>

        <div className="mt-4 flex items-center justify-between">
          <label
            htmlFor="admin-recipe-image-alt"
            className="text-sm font-medium"
          >
            Descripción de la imagen
          </label>

          <span className="text-xs text-muted-foreground">
            {imageAlt.length}/180
          </span>
        </div>

        <textarea
          id="admin-recipe-image-alt"
          rows={3}
          maxLength={180}
          disabled={disabled}
          value={imageAlt}
          onChange={(event) => {
            setImageAlt(event.target.value);
            setFeedback(null);
          }}
          className="mt-2 w-full resize-y rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-brand disabled:opacity-50"
          placeholder="Describe el plato y los elementos visibles en la fotografía."
        />

        <p className="mt-2 text-xs text-muted-foreground">
          Entre 3 y 180 caracteres.
        </p>

        {validation.success && (
          <p className="mt-2 flex items-center gap-2 text-xs font-medium text-secondary-hover">
            <CheckCircle2 className="size-4" />
            Texto alternativo válido
          </p>
        )}
      </div>

      {/* DETACH ACTION */}

      {hasSavedImage && !selected && (
        <div className="mt-5">
          {status === "published" ? (
            <p className="text-xs leading-5 text-muted-foreground">
              Las recetas publicadas deben conservar una imagen.
              Puedes sustituirla sin retirar la anterior manualmente.
            </p>
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-50"
            >
              <Trash2 className="size-4" />

              Retirar imagen
            </button>
          )}
        </div>
      )}

      {confirmDelete && status !== "published" && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800"
        >
          <p className="font-semibold">
            ¿Retirar la fotografía principal?
          </p>

          <p className="mt-2 text-sm">
            Se desvinculará de la receta.
            El archivo se gestionará mediante la cola de limpieza segura.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => void handleDetach()}
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy === "deleting"
                ? "Retirando..."
                : "Confirmar retirada"}
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* CONFLICT AND UNCERTAIN RESULT */}

      {mutationBlocked && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900"
        >
          <p className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="size-5" />
            Es necesario recargar la receta
          </p>

          <p className="mt-2 text-sm">
            La revisión de la imagen ha cambiado o no se ha podido
            confirmar una operación. No se realizarán nuevos cambios
            hasta recargar la receta.
          </p>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() => {
              if (operationLock.current) {
                return;
              }

              if (
                isDirty &&
                !window.confirm(
                  "Se descartarán los cambios locales no guardados. ¿Continuar?",
                )
              ) {
                return;
              }

              allowNavigation.current = true;
              window.location.reload();
            }}
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-surface px-4 py-2 text-sm font-semibold"
          >
            <RefreshCw className="size-4" />

            Recargar receta
          </button>
        </div>
      )}

      {/* FEEDBACK */}

      {feedback && (
        <div
          role={
            feedback.type === "error"
              ? "alert"
              : "status"
          }
          className={`mt-5 rounded-xl border p-4 text-sm ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : feedback.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-border bg-page-muted/30"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {isDirty && (
        <p className="mt-4 text-xs text-amber-700">
          Tienes cambios sin guardar.
        </p>
      )}

      {/* NAVIGATION */}

      <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <Link
          href={previousStepHref}
          className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold"
        >
          <ArrowLeft className="size-4" />

          Anterior
        </Link>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canSave}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            {busy === "saving" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}

            Guardar cambios
          </button>

          <button
            type="button"
            disabled={!canContinue && !canSave}
            onClick={() => {
              if (operationLock.current) {
                return;
              }

              if (canSave) {
                void handleSave(true);
                return;
              }

              if (canContinue) {
                router.push(nextStepHref);
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-inverse disabled:opacity-50"
          >
            {isDirty
              ? "Guardar y continuar"
              : "Continuar"}

            <ArrowRight className="size-4" />
          </button>
        </div>
      </footer>

    </section>
  );
}