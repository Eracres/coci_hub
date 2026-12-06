export const MAX_RECIPE_IMAGE_SIZE = 5 * 1024 * 1024;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const REVISION_PATTERN = /^(0|[1-9][0-9]{0,18})$/;

const MAX_REVISION = BigInt("9223372036854775807");

const IMAGE_NAME_PATTERN =
  /^main(?:-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?\.(jpg|jpeg|png|webp)$/;

export type RecipeImageSnapshot = {
  recipeId: string;
  imagePath: string | null;
  imageAlt: string | null;
  revision: string;
};

export type RecipeImageKind = {
  extension: "jpg" | "png" | "webp";
  contentType: "image/jpeg" | "image/png" | "image/webp";
};

export type RecipeImageFailureCode =
  | "invalid"
  | "conflict"
  | "unavailable"
  | "upload_failed"
  | "uncertain";

export type RecipeImageWorkflowResult =
  | {
      success: true;
      snapshot: RecipeImageSnapshot;
      message: string;
    }
  | {
      success: false;
      code: RecipeImageFailureCode;
      message: string;
    };

type Reply = {
  data: unknown;
  error: unknown;
};

export type RecipeImageWorkflowPort = {
  snapshot(recipeId: string): Promise<Reply>;

  reserve(
    recipeId: string,
    expectedRevision: string,
    extension: RecipeImageKind["extension"],
  ): Promise<Reply>;

  upload(
    path: string,
    file: File,
    contentType: RecipeImageKind["contentType"],
  ): Promise<Reply>;

  finalize(
    recipeId: string,
    reservationId: string,
    alt: string,
  ): Promise<Reply>;

  edit(
    recipeId: string,
    expectedRevision: string,
    path: string | null,
    alt: string | null,
  ): Promise<Reply>;
};

export type RecipeImageCommand =
  | {
      kind: "save";
      recipeId: string;
      expectedRevision: string;
      imageAlt: string;
      file: File | null;
    }
  | {
      kind: "detach";
      recipeId: string;
      expectedRevision: string;
    };

export function isRecipeImageRecipeId(
  value: unknown,
): value is string {
  return typeof value === "string" &&
    value.length === 36 &&
    UUID_PATTERN.test(value);
}

export function isRecipeImageRevision(
  value: unknown,
): value is string {
  return typeof value === "string" &&
    REVISION_PATTERN.test(value) &&
    BigInt(value) <= MAX_REVISION;
}

function record(
  value: unknown,
): Record<string, unknown> | null {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function validPath(
  recipeId: string,
  path: string,
): boolean {
  const prefix = `recipes/${recipeId}/`;

  return path.startsWith(prefix) &&
    IMAGE_NAME_PATTERN.test(path.slice(prefix.length));
}

export function parseRecipeImageSnapshot(
  value: unknown,
  recipeId: string,
): RecipeImageSnapshot | null {
  const item = record(value);

  if (
    !item ||
    !isRecipeImageRecipeId(recipeId) ||
    item.recipeId !== recipeId ||
    !isRecipeImageRevision(item.revision)
  ) {
    return null;
  }

  if (
    item.imagePath !== null &&
    (
      typeof item.imagePath !== "string" ||
      !validPath(recipeId, item.imagePath)
    )
  ) {
    return null;
  }

  if (
    item.imageAlt !== null &&
    typeof item.imageAlt !== "string"
  ) {
    return null;
  }

  return {
    recipeId,
    imagePath: item.imagePath as string | null,
    imageAlt: item.imageAlt as string | null,
    revision: item.revision,
  };
}

function parseReservation(
  value: unknown,
  recipeId: string,
  expectedRevision: string,
  extension: RecipeImageKind["extension"],
) {
  const item = record(value);

  if (
    !item ||
    item.recipeId !== recipeId ||
    !isRecipeImageRecipeId(item.reservationId) ||
    item.expectedRevision !== expectedRevision ||
    item.imagePath !==
      `recipes/${recipeId}/main-${item.reservationId}.${extension}` ||
    typeof item.expiresAt !== "string" ||
    !Number.isFinite(Date.parse(item.expiresAt))
  ) {
    return null;
  }

  return {
    reservationId: item.reservationId,
    imagePath: item.imagePath as string,
    expiresAt: item.expiresAt,
  };
}

export async function detectRecipeImageKind(
  file: File,
): Promise<RecipeImageKind | null> {
  const bytes = new Uint8Array(
    await file.slice(0, 12).arrayBuffer(),
  );

  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return {
      extension: "jpg",
      contentType: "image/jpeg",
    };
  }

  if (
    bytes.length >= 8 &&
    [137, 80, 78, 71, 13, 10, 26, 10]
      .every((byte, index) => bytes[index] === byte)
  ) {
    return {
      extension: "png",
      contentType: "image/png",
    };
  }

  if (
    bytes.length >= 12 &&
    [82, 73, 70, 70]
      .every((byte, index) => bytes[index] === byte) &&
    [87, 69, 66, 80]
      .every((byte, index) => bytes[index + 8] === byte)
  ) {
    return {
      extension: "webp",
      contentType: "image/webp",
    };
  }

  return null;
}

function failure(
  code: RecipeImageFailureCode,
  message: string,
): RecipeImageWorkflowResult {
  return {
    success: false,
    code,
    message,
  };
}

function conflict(): RecipeImageWorkflowResult {
  return failure(
    "conflict",
    "La imagen ha cambiado desde que abriste el editor. " +
      "Recarga la receta antes de volver a guardar.",
  );
}

function fromError(
  error: unknown,
  fallback: RecipeImageFailureCode,
  message: string,
): RecipeImageWorkflowResult {
  if (record(error)?.code === "PT409") {
    return conflict();
  }

  if (record(error)?.code === "PT429") {
    return failure(
      "unavailable",
      "Has alcanzado el límite temporal de reservas de imágenes. " +
        "Inténtalo más tarde.",
    );
  }

  return failure(fallback, message);
}

function success(
  snapshot: RecipeImageSnapshot,
  message: string,
): RecipeImageWorkflowResult {
  return {
    success: true,
    snapshot,
    message,
  };
}

function matchesResult(
  snapshot: RecipeImageSnapshot | null,
  path: string | null,
  alt: string | null,
  revision: string,
): snapshot is RecipeImageSnapshot {
  return snapshot !== null &&
    snapshot.imagePath === path &&
    snapshot.imageAlt === alt &&
    snapshot.revision === revision;
}

export async function executeRecipeImageWorkflow(
  port: RecipeImageWorkflowPort,
  command: RecipeImageCommand,
): Promise<RecipeImageWorkflowResult> {
  const { recipeId, expectedRevision } = command;

  if (
    !isRecipeImageRecipeId(recipeId) ||
    !isRecipeImageRevision(expectedRevision) ||
    !["save", "detach"].includes(command.kind)
  ) {
    return failure(
      "invalid",
      "La solicitud de edición de imagen no es válida.",
    );
  }

  let imageKind: RecipeImageKind | null = null;
  let imageAlt: string | null = null;

  try {
    if (command.kind === "save") {
      if (typeof command.imageAlt !== "string") {
        return failure("invalid", "El texto alternativo no es válido.");
      }

      imageAlt = command.imageAlt.trim();

      if (imageAlt.length < 3 || imageAlt.length > 180) {
        return failure(
          "invalid",
          "El texto alternativo debe contener entre 3 y 180 caracteres.",
        );
      }

      if (command.file !== null) {
        if (
          !(command.file instanceof File) ||
          command.file.size === 0 ||
          command.file.size > MAX_RECIPE_IMAGE_SIZE
        ) {
          return failure(
            "invalid",
            "Selecciona una imagen válida de hasta 5 MB.",
          );
        }

        imageKind = await detectRecipeImageKind(command.file);

        if (!imageKind) {
          return failure(
            "invalid",
            "Formato no válido. Utiliza JPG, PNG o WebP.",
          );
        }
      }
    }

    const initialReply = await port.snapshot(recipeId);

    if (initialReply.error) {
      return fromError(
        initialReply.error,
        "unavailable",
        "No se pudo comprobar el estado de la imagen.",
      );
    }

    const initial = parseRecipeImageSnapshot(
      initialReply.data,
      recipeId,
    );

    if (!initial) {
      return failure(
        "unavailable",
        "No se pudo obtener una revisión válida de la imagen.",
      );
    }

    // Never adopt a newer revision automatically.
    if (initial.revision !== expectedRevision) {
      return conflict();
    }

    // ALT-only edits and detachment require no upload.
    if (
      command.kind === "detach" ||
      (command.kind === "save" && command.file === null)
    ) {
      const path = command.kind === "detach"
        ? null
        : initial.imagePath;

      const alt = command.kind === "detach"
        ? null
        : imageAlt;

      if (command.kind === "save" && path === null) {
        return failure(
          "invalid",
          "Selecciona una imagen antes de continuar.",
        );
      }

      const changed =
        initial.imagePath !== path ||
        initial.imageAlt !== alt;

      const resultRevision = changed
        ? (BigInt(expectedRevision) + BigInt(1)).toString()
        : expectedRevision;

      const reply = await port.edit(
        recipeId,
        expectedRevision,
        path,
        alt,
      );

      if (reply.error) {
        return fromError(
          reply.error,
          "uncertain",
          "No se pudo confirmar el cambio. Recarga la receta.",
        );
      }

      const updated = parseRecipeImageSnapshot(
        reply.data,
        recipeId,
      );

      if (!matchesResult(updated, path, alt, resultRevision)) {
        return failure(
          "uncertain",
          "No se pudo verificar el cambio. Recarga la receta.",
        );
      }

      return success(
        updated,
        command.kind === "detach"
          ? "Imagen retirada correctamente."
          : "Texto alternativo guardado correctamente.",
      );
    }

    if (
      command.kind !== "save" ||
      !command.file ||
      !imageKind ||
      imageAlt === null
    ) {
      return failure("invalid", "Solicitud de imagen incompleta.");
    }

    // The database generates the immutable object path.
    const reserved = await port.reserve(
      recipeId,
      expectedRevision,
      imageKind.extension,
    );

    if (reserved.error) {
      return fromError(
        reserved.error,
        "unavailable",
        "No se pudo reservar la subida de la imagen.",
      );
    }

    const reservation = parseReservation(
      reserved.data,
      recipeId,
      expectedRevision,
      imageKind.extension,
    );

    if (
      !reservation ||
      Date.parse(reservation.expiresAt) <= Date.now()
    ) {
      return failure(
        "uncertain",
        "No se pudo verificar la reserva. Recarga la receta.",
      );
    }

    const uploaded = await port.upload(
      reservation.imagePath,
      command.file,
      imageKind.contentType,
    );

    if (uploaded.error) {
      return failure(
        "upload_failed",
        "No se pudo confirmar la subida. " +
          "Recarga la receta antes de volver a intentarlo.",
      );
    }

    const finalized = await port.finalize(
      recipeId,
      reservation.reservationId,
      imageAlt,
    );

    if (finalized.error) {
      // Never delete the object following an ambiguous failure.
      // Reconciliation handles abandoned reservations.
      return fromError(
        finalized.error,
        "uncertain",
        "No se pudo confirmar la vinculación de la imagen. " +
          "Recarga la receta antes de volver a intentarlo.",
      );
    }

    const updated = parseRecipeImageSnapshot(
      finalized.data,
      recipeId,
    );

    const nextRevision =
      (BigInt(expectedRevision) + BigInt(1)).toString();

    if (
      !matchesResult(
        updated,
        reservation.imagePath,
        imageAlt,
        nextRevision,
      )
    ) {
      return failure(
        "uncertain",
        "No se pudo verificar la imagen guardada. Recarga la receta.",
      );
    }

    return success(
      updated,
      "Imagen guardada correctamente.",
    );

  } catch {
    // Network failures may occur after a successful database commit.
    // Do not retry mutations or remove any Storage object here.
    return failure(
      "uncertain",
      "No se pudo confirmar la operación. " +
        "Recarga la receta antes de volver a intentarlo.",
    );
  }
}
