// Client-side optimisation only. Server validation and reservation remain authoritative.
export type PhotoPurpose = "recipe" | "comment";
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;

export function targetPhotoDimensions(width: number, height: number, purpose: PhotoPurpose) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0 || width * height > MAX_PIXELS) {
    throw new Error("Dimensiones de fotografía no válidas o demasiado grandes.");
  }
  const max = purpose === "recipe" ? 1600 : 1200;
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// Do not flatten animated PNG or WebP. Inspect chunk boundaries, not arbitrary text.
export function isAnimatedPhoto(bytes: Uint8Array, type: string): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (i: number) => String.fromCharCode(...bytes.subarray(i, i + 4));
  if (type === "image/png") {
    if (bytes.length < 8 || tag(0) !== "\x89PNG" || view.getUint32(4) !== 0x0d0a1a0a) throw new Error("PNG no válido.");
    for (let i = 8; i + 12 <= bytes.length;) {
      const size = view.getUint32(i);
      if (size > bytes.length - i - 12) throw new Error("PNG no válido.");
      if (tag(i + 4) === "acTL") return true;
      if (tag(i + 4) === "IEND") return false;
      i += size + 12;
    }
    throw new Error("PNG incompleto.");
  }
  if (type === "image/webp") {
    if (bytes.length < 12 || tag(0) !== "RIFF" || tag(8) !== "WEBP" || view.getUint32(4, true) + 8 !== bytes.length) throw new Error("WebP no válido.");
    for (let i = 12; i + 8 <= bytes.length;) {
      const size = view.getUint32(i + 4, true);
      if (size + (size % 2) > bytes.length - i - 8) throw new Error("WebP no válido.");
      if (tag(i) === "ANIM" || tag(i) === "ANMF" || (tag(i) === "VP8X" && size >= 1 && (bytes[i + 8] & 2) !== 0)) return true;
      i += 8 + size + size % 2;
    }
    return false;
  }
  if (type !== "image/jpeg" || bytes.length < 3 || bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) throw new Error("JPEG no válido.");
  return false;
}

export async function prepareUserPhoto(file: File, purpose: PhotoPurpose): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size <= 0 || file.size > MAX_BYTES) throw new Error("Fotografía no válida.");
  const animated = isAnimatedPhoto(new Uint8Array(await file.arrayBuffer()), file.type);
  const url = URL.createObjectURL(file);
  let canvas: HTMLCanvasElement | undefined;
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const dimensions = targetPhotoDimensions(image.naturalWidth, image.naturalHeight, purpose);
    if (animated) return file;
    canvas = document.createElement("canvas");
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(image, 0, 0, dimensions.width, dimensions.height);
    const outputCanvas = canvas;
    const blob = await new Promise<Blob | null>(resolve => outputCanvas.toBlob(resolve, "image/webp", purpose === "recipe" ? 0.85 : 0.82));
    if (!blob || blob.type !== "image/webp" || blob.size <= 0 || blob.size >= file.size) return file;
    // Confirm the encoder actually returned a WebP before changing the MIME/name.
    if (isAnimatedPhoto(new Uint8Array(await blob.arrayBuffer()), blob.type)) return file;
    const name = file.name.replace(/\.[^.]*$/, "") || "foto";
    return new File([blob], `${name}.webp`, { type: "image/webp", lastModified: file.lastModified });
  } finally {
    if (canvas) { canvas.width = 0; canvas.height = 0; }
    URL.revokeObjectURL(url);
  }
}
