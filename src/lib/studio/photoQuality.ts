// Reglas de calidad de la foto. Los umbrales viven en src/data/studio.ts.

export type Point = { x: number; y: number };

export type QualityIssue =
  | "no-face"
  | "many-faces"
  | "low-resolution"
  | "face-small"
  | "face-cut"
  | "turned"
  | "dark"
  | "bright";

export type QualityThresholds = {
  minImageSide: number;
  /** Ancho del rostro respecto al lado menor de la foto. */
  minFaceRatio: number;
  minFacePx: number;
  /** Giros máximos, en grados. */
  maxYaw: number;
  maxPitch: number;
  maxRoll: number;
  /** Luminancia media del rostro, 0-255. */
  minBrightness: number;
  maxBrightness: number;
};

/** Caja del rostro en coordenadas normalizadas (0-1). */
export function faceBox(landmarks: Point[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const { x, y } of landmarks) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return { minX, minY, maxX, maxY };
}

/** Giro de la cabeza a partir de la matriz 4x4 (por columnas) de MediaPipe. */
export function headAngles(m: ArrayLike<number>) {
  const deg = 180 / Math.PI;
  return {
    yaw: Math.atan2(m[8], m[10]) * deg,
    pitch: Math.atan2(-m[9], Math.hypot(m[8], m[10])) * deg,
    roll: Math.atan2(m[1], m[0]) * deg,
  };
}

export function checkQuality(
  input: {
    faces: Point[][];
    matrix?: ArrayLike<number>;
    /** Dimensiones del archivo original. */
    sourceWidth: number;
    sourceHeight: number;
    /** Dimensiones de la copia analizada. */
    width: number;
    height: number;
    brightness?: number;
  },
  t: QualityThresholds,
): QualityIssue[] {
  if (input.faces.length === 0) return ["no-face"];
  if (input.faces.length > 1) return ["many-faces"];

  const issues: QualityIssue[] = [];
  const box = faceBox(input.faces[0]);
  const facePx = (box.maxX - box.minX) * input.width;

  if (Math.min(input.sourceWidth, input.sourceHeight) < t.minImageSide)
    issues.push("low-resolution");
  if (facePx < t.minFacePx || facePx / Math.min(input.width, input.height) < t.minFaceRatio)
    issues.push("face-small");
  if (box.minX < 0 || box.minY < 0 || box.maxX > 1 || box.maxY > 1) issues.push("face-cut");
  if (input.matrix) {
    const a = headAngles(input.matrix);
    if (Math.abs(a.yaw) > t.maxYaw || Math.abs(a.pitch) > t.maxPitch || Math.abs(a.roll) > t.maxRoll)
      issues.push("turned");
  }
  if (input.brightness !== undefined) {
    if (input.brightness < t.minBrightness) issues.push("dark");
    else if (input.brightness > t.maxBrightness) issues.push("bright");
  }
  return issues;
}

/** Luminancia media de la zona del rostro, muestreada en 64x64. */
export function faceBrightness(canvas: HTMLCanvasElement, landmarks: Point[]): number | undefined {
  const box = faceBox(landmarks);
  const x = Math.max(0, box.minX) * canvas.width;
  const y = Math.max(0, box.minY) * canvas.height;
  const w = Math.min(1, box.maxX) * canvas.width - x;
  const h = Math.min(1, box.maxY) * canvas.height - y;
  const sample = document.createElement("canvas");
  sample.width = sample.height = 64;
  const ctx = sample.getContext("2d", { willReadFrequently: true });
  if (!ctx || w < 1 || h < 1) return undefined;
  ctx.drawImage(canvas, x, y, w, h, 0, 0, 64, 64);
  const { data } = ctx.getImageData(0, 0, 64, 64);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4)
    sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  return sum / (data.length / 4);
}

export type GuideHint = "no-face" | "many-faces" | "far" | "close" | "off-center" | "turned" | "ok";

/** Óvalo guía de la cámara, en píxeles del video. */
export function guideOval(width: number, height: number) {
  const w = Math.min(width * 0.65, height * 0.56);
  return { cx: width / 2, cy: height / 2, rx: w / 2, ry: w / 1.5 };
}

/** Indica cómo colocarse para que el rostro llene el óvalo. */
export function guideHint(
  faces: Point[][],
  matrix: ArrayLike<number> | undefined,
  width: number,
  height: number,
  t: QualityThresholds,
): GuideHint {
  if (faces.length === 0) return "no-face";
  if (faces.length > 1) return "many-faces";
  const oval = guideOval(width, height);
  const box = faceBox(faces[0]);
  const faceWidth = (box.maxX - box.minX) * width;
  if (faceWidth < oval.rx * 2 * 0.75) return "far";
  if (faceWidth > oval.rx * 2 * 1.15) return "close";
  const dx = ((box.minX + box.maxX) / 2) * width - oval.cx;
  const dy = ((box.minY + box.maxY) / 2) * height - oval.cy;
  if (Math.hypot(dx, dy) > oval.rx * 0.35) return "off-center";
  if (matrix) {
    const a = headAngles(matrix);
    if (Math.abs(a.yaw) > t.maxYaw || Math.abs(a.pitch) > t.maxPitch || Math.abs(a.roll) > t.maxRoll)
      return "turned";
  }
  return "ok";
}
