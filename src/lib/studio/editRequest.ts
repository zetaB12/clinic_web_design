// Prepara lo que se envía para simular: un recorte del rostro y su máscara.
// Solo sale del dispositivo el recorte, no la foto completa.
import { REGION_OPTIONS, type Polygon, type RegionId } from "./regions.ts";
import { faceBox, type Point } from "./photoQuality.ts";

const TARGET_PIXELS = 1024 * 1280;

/** Cuánto se amplía cada zona, como fracción del ancho del rostro. */
const GROW: Record<RegionId, number> = {
  frente: 0.01, ojeras: 0.008, nariz: 0.02, labios: 0.02, mejillas: 0.01, mandibula: 0.03, piel: 0,
};
/** Cuánto se amplía el hueco protegido (ojo abierto, labios), como fracción del ancho del rostro. */
const HOLE_GROW: Partial<Record<RegionId, number>> = { ojeras: 0.03 };
const FEATHER = 0.02;

export type Crop = { sx: number; sy: number; sw: number; sh: number; width: number; height: number };

const round16 = (n: number) => Math.max(16, Math.round(n / 16) * 16);

/** Recorte alrededor del rostro (con margen) y tamaño de salida admitido por la API. */
export function computeCrop(landmarks: Point[], photoWidth: number, photoHeight: number): Crop {
  const box = faceBox(landmarks);
  const fw = (box.maxX - box.minX) * photoWidth;
  const fh = (box.maxY - box.minY) * photoHeight;
  const sx = Math.max(0, box.minX * photoWidth - 0.35 * fw);
  const sy = Math.max(0, box.minY * photoHeight - 0.4 * fh);
  const sw = Math.min(photoWidth, box.maxX * photoWidth + 0.35 * fw) - sx;
  const sh = Math.min(photoHeight, box.maxY * photoHeight + 0.3 * fh) - sy;
  const scale = Math.sqrt(TARGET_PIXELS / (sw * sh));
  return { sx, sy, sw, sh, width: round16(sw * scale), height: round16(sh * scale) };
}

/** Puntos de la foto expresados sobre el recorte. */
export const cropLandmarks = (landmarks: Point[], c: Crop, photoWidth: number, photoHeight: number) =>
  landmarks.map(({ x, y }) => ({ x: (x * photoWidth - c.sx) / c.sw, y: (y * photoHeight - c.sy) / c.sh }));

export function newCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  return { canvas, ctx };
}

/** Traza en blanco las zonas elegidas; `extra` las amplía (px). */
function paintRegions(landmarks: Point[], regions: RegionId[], width: number, height: number, extra: number) {
  const { canvas, ctx } = newCanvas(width, height);
  const box = faceBox(landmarks);
  const faceWidth = (box.maxX - box.minX) * width;
  const trace = (polygon: Polygon) => {
    polygon.forEach((i, n) => {
      const x = landmarks[i].x * width;
      const y = landmarks[i].y * height;
      if (n === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  };
  // Huecos protegidos (ojo abierto, labios): nunca se editan, ni con el borde suave.
  const guard = newCanvas(width, height);
  guard.ctx.fillStyle = guard.ctx.strokeStyle = "#fff";
  guard.ctx.lineJoin = "round";
  ctx.fillStyle = ctx.strokeStyle = "#fff";
  ctx.lineJoin = "round";
  for (const region of REGION_OPTIONS) {
    if (!regions.includes(region.id)) continue;
    ctx.beginPath();
    region.polygons.forEach(trace);
    ctx.fill();
    const grow = GROW[region.id] * faceWidth + extra;
    // Con huecos sin margen propio (Piel) no se amplía: taparía ojos y labios.
    if (grow > 0 && (!region.holes.length || HOLE_GROW[region.id])) {
      ctx.lineWidth = grow * 2;
      ctx.stroke();
    }
    const guarded = [...region.holes, ...region.protect];
    if (!guarded.length) continue;
    const holeGrow = (HOLE_GROW[region.id] ?? 0) * faceWidth;
    for (const target of [ctx, guard.ctx]) {
      target.save();
      target.globalCompositeOperation = target === ctx ? "destination-out" : "source-over";
      target.beginPath();
      guarded.forEach(trace);
      target.fill();
      if (holeGrow > 0) {
        target.lineWidth = holeGrow * 2;
        target.stroke();
      }
      target.restore();
    }
  }
  return { canvas, guard: guard.canvas, faceWidth };
}

export function buildEditImages(photo: HTMLCanvasElement, landmarks: Point[], regions: RegionId[]) {
  const crop = computeCrop(landmarks, photo.width, photo.height);
  const { width, height } = crop;
  const points = cropLandmarks(landmarks, crop, photo.width, photo.height);

  const base = newCanvas(width, height);
  base.ctx.drawImage(photo, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, width, height);

  const shape = paintRegions(points, regions, width, height, 0);
  const feather = FEATHER * shape.faceWidth;

  // Máscara para la API: opaca, con las zonas a editar transparentes.
  const mask = newCanvas(width, height);
  mask.ctx.fillRect(0, 0, width, height);
  mask.ctx.globalCompositeOperation = "destination-out";
  mask.ctx.drawImage(paintRegions(points, regions, width, height, feather).canvas, 0, 0);

  // Máscara para componer: borde suave. Se usa la sombra porque Safari no admite ctx.filter.
  const blend = newCanvas(width, height);
  blend.ctx.shadowColor = "#fff";
  blend.ctx.shadowBlur = feather * 2;
  blend.ctx.shadowOffsetX = width * 2;
  blend.ctx.drawImage(shape.canvas, -width * 2, 0);
  blend.ctx.shadowColor = "transparent";
  blend.ctx.globalCompositeOperation = "destination-out";
  blend.ctx.drawImage(shape.guard, 0, 0);

  return { base: base.canvas, mask: mask.canvas, blend: blend.canvas, landmarks: points };
}
