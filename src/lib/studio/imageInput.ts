// Validación y lectura local de la foto. Nada de esto sale del navegador.

export type ImageFormat = "jpeg" | "png" | "webp" | "heic" | "unknown";

export type FileErrorCode = "too-large" | "unsupported" | "heic-failed" | "unreadable";

export class PhotoError extends Error {
  code: FileErrorCode;
  constructor(code: FileErrorCode) {
    super(code);
    this.code = code;
  }
}

export type Photo = {
  /** Copia de trabajo, ya orientada y reducida. */
  canvas: HTMLCanvasElement;
  /** Dimensiones del archivo original. */
  sourceWidth: number;
  sourceHeight: number;
};

const HEIC_BRANDS = ["heic", "heix", "hevc", "hevx", "heim", "heis"];

/** Formato real según los primeros bytes; no se confía en la extensión ni en el MIME. */
export function detectFormat(head: Uint8Array): ImageFormat {
  const ascii = (from: number, to: number) => String.fromCharCode(...head.slice(from, to));

  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "jpeg";
  if (head[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(4, 8) === "ftyp") {
    // Caja ftyp: marca principal en 8-12 y marcas compatibles desde el byte 16.
    const boxEnd = Math.min(((head[2] << 8) | head[3]) || head.length, head.length);
    const brands = [ascii(8, 12)];
    for (let i = 16; i + 4 <= boxEnd; i += 4) brands.push(ascii(i, i + 4));
    if (brands.some((b) => HEIC_BRANDS.includes(b))) return "heic";
    // "mif1" es el contenedor genérico HEIF; AVIF también lo usa y no se admite.
    if (brands[0] === "mif1" && !brands.includes("avif")) return "heic";
  }
  return "unknown";
}

/** Dibuja la fuente en un canvas cuyo lado mayor no supera maxSide. */
export function toCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
  maxSide: number,
): HTMLCanvasElement {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new PhotoError("unreadable");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// <img> aplica la orientación EXIF en los navegadores actuales.
async function decode(blob: Blob, maxSide: number): Promise<Photo> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const { naturalWidth: w, naturalHeight: h } = img;
    return { canvas: toCanvas(img, w, h, maxSide), sourceWidth: w, sourceHeight: h };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function loadPhoto(
  file: Blob,
  limits: { maxBytes: number; maxSide: number },
): Promise<Photo> {
  if (file.size > limits.maxBytes) throw new PhotoError("too-large");
  const format = detectFormat(new Uint8Array(await file.slice(0, 64).arrayBuffer()));
  if (format === "unknown") throw new PhotoError("unsupported");

  try {
    return await decode(file, limits.maxSide);
  } catch {
    if (format !== "heic") throw new PhotoError("unreadable");
  }

  // Solo si el navegador no abre HEIC se descarga el conversor.
  try {
    const { heicTo } = await import("heic-to");
    const jpeg = await heicTo({ blob: file, type: "image/jpeg", quality: 0.92 });
    return await decode(jpeg, limits.maxSide);
  } catch {
    throw new PhotoError("heic-failed");
  }
}
