// Labios más llenos sin IA generativa: se deforma la propia foto, como el
// "licuar" de un editor. Son los mismos labios (forma, color y textura de la
// persona), solo con más proporción. Es determinista: el mismo resultado
// cada vez, sin enviar la foto a ningún servicio.
import type { Point } from "./photoQuality.ts";
import { LIPS_INNER, LIPS_OUTER } from "./regions.ts";

/** Aumento aproximado de la altura de los labios (0.2 = 20 %). */
export const LIP_VOLUME = 0.2;
/** Intensidad del brillo e hidratación, de 0 (ninguno) a 1 (muy marcado). */
export const LIP_GLOSS = 0.5;

// Puntos de la malla: comisuras, centro del labio superior y del inferior.
const CORNER_RIGHT = 61;
const CORNER_LEFT = 291;
const TOP = 0;
const BOTTOM = 17;
const LOWER_INNER = 14;

/** Núcleo con aumento uniforme y bajada suave hasta 1 en el borde de la zona. */
const CORE = 0.55;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Geometry = {
  center: { x: number; y: number };
  cos: number;
  sin: number;
  rx: number;
  ry: number;
  gainX: number;
  gainY: number;
  mouthWidth: number;
  lipHeight: number;
};

function geometry(landmarks: Point[], width: number, height: number, volume: number): Geometry | null {
  const px = (i: number) => ({ x: landmarks[i].x * width, y: landmarks[i].y * height });
  const a = px(CORNER_RIGHT);
  const b = px(CORNER_LEFT);
  const center = { x: (a.x + b.x) / 2, y: (px(TOP).y + px(BOTTOM).y) / 2 };
  const mouthWidth = Math.hypot(b.x - a.x, b.y - a.y);
  const lipHeight = Math.hypot(px(BOTTOM).x - px(TOP).x, px(BOTTOM).y - px(TOP).y);
  if (mouthWidth < 8 || lipHeight < 2) return null;
  // Ejes de la boca (sigue la inclinación de la cabeza).
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  return {
    center, mouthWidth, lipHeight,
    cos: Math.cos(angle), sin: Math.sin(angle),
    rx: mouthWidth * 0.62,
    ry: Math.max(lipHeight * 1.3, mouthWidth * 0.2),
    gainX: volume * 0.25,
    gainY: volume,
  };
}

const weightAt = (g: Geometry, u: number, v: number) =>
  1 - smoothstep(CORE, 1, Math.hypot(u / g.rx, v / g.ry));

/** Dónde queda en la foto ya deformada un punto de la foto original. */
function moved(g: Geometry, p: { x: number; y: number }) {
  const dx = p.x - g.center.x;
  const dy = p.y - g.center.y;
  const u = dx * g.cos + dy * g.sin;
  const v = -dx * g.sin + dy * g.cos;
  const w = weightAt(g, u, v);
  const mu = u * (1 + g.gainX * w);
  const mv = v * (1 + g.gainY * w);
  return { x: g.center.x + mu * g.cos - mv * g.sin, y: g.center.y + mu * g.sin + mv * g.cos };
}

/**
 * Devuelve una copia RGBA con los labios ampliados.
 * `landmarks` está en coordenadas normalizadas (0 a 1) de la misma imagen.
 */
export function warpLips(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  landmarks: Point[],
  volume = LIP_VOLUME,
) {
  const out = new Uint8ClampedArray(src);
  const g = geometry(landmarks, width, height, volume);
  if (!g) return out;
  const { center, cos, sin, rx, ry, gainX, gainY } = g;

  const x0 = Math.max(0, Math.floor(center.x - rx - ry));
  const x1 = Math.min(width - 1, Math.ceil(center.x + rx + ry));
  const y0 = Math.max(0, Math.floor(center.y - rx - ry));
  const y1 = Math.min(height - 1, Math.ceil(center.y + rx + ry));

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - center.x;
      const dy = y - center.y;
      const u = dx * cos + dy * sin;
      const v = -dx * sin + dy * cos;
      if (Math.hypot(u / rx, v / ry) >= 1) continue;
      const w = weightAt(g, u, v);
      // Mapa inverso: cada píxel nuevo toma el color de un punto más cercano al centro.
      const su = u / (1 + gainX * w);
      const sv = v / (1 + gainY * w);
      const sx = center.x + su * cos - sv * sin;
      const sy = center.y + su * sin + sv * cos;

      const fx = Math.min(width - 1.001, Math.max(0, sx));
      const fy = Math.min(height - 1.001, Math.max(0, sy));
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const tx = fx - ix;
      const ty = fy - iy;
      const o = (y * width + x) * 4;
      for (let c = 0; c < 4; c++) {
        const p00 = src[(iy * width + ix) * 4 + c];
        const p10 = src[(iy * width + ix + 1) * 4 + c];
        const p01 = src[((iy + 1) * width + ix) * 4 + c];
        const p11 = src[((iy + 1) * width + ix + 1) * 4 + c];
        out[o + c] = (p00 * (1 - tx) + p10 * tx) * (1 - ty) + (p01 * (1 - tx) + p11 * tx) * ty;
      }
    }
  }
  return out;
}


/** Máscara suave (0 a 1) de los labios ya deformados, en la caja `box`. */
function lipMask(landmarks: Point[], width: number, height: number, g: Geometry, box: Box) {
  const ring = (ids: number[]) =>
    ids.map((i) => moved(g, { x: landmarks[i].x * width, y: landmarks[i].y * height }));
  const rings = [ring(LIPS_OUTER), ring(LIPS_INNER)];
  const w = box.x1 - box.x0 + 1;
  const h = box.y1 - box.y0 + 1;
  const mask = new Float32Array(w * h);
  const inside = (x: number, y: number) => {
    let hits = 0;
    for (const poly of rings) {
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i];
        const b = poly[j];
        if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hits++;
      }
    }
    return hits % 2 === 1;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let n = 0;
      for (const oy of [0.17, 0.5, 0.83]) for (const ox of [0.17, 0.5, 0.83]) if (inside(box.x0 + x + ox, box.y0 + y + oy)) n++;
      mask[y * w + x] = n / 9;
    }
  // Borde suave: desenfoque por cajas, en horizontal y en vertical.
  const r = Math.max(1, Math.round(g.mouthWidth * 0.012));
  const blur = (vertical: boolean) => {
    const copy = Float32Array.from(mask);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let k = -r; k <= r; k++) {
          const xx = vertical ? x : Math.min(w - 1, Math.max(0, x + k));
          const yy = vertical ? Math.min(h - 1, Math.max(0, y + k)) : y;
          sum += copy[yy * w + xx];
        }
        mask[y * w + x] = sum / (2 * r + 1);
      }
  };
  blur(false);
  blur(true);
  return { mask, w };
}

type Box = { x0: number; y0: number; x1: number; y1: number };

/**
 * Brillo e hidratación suaves solo sobre los labios (ya deformados): un poco más
 * de color y un reflejo en el centro del labio inferior. No redibuja nada.
 * Devuelve una copia RGBA.
 */
export function glossLips(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  landmarks: Point[],
  volume = LIP_VOLUME,
  strength = LIP_GLOSS,
) {
  const out = new Uint8ClampedArray(src);
  const g = geometry(landmarks, width, height, volume);
  if (!g || strength <= 0) return out;
  const box: Box = {
    x0: Math.max(0, Math.floor(g.center.x - g.rx - 4)),
    x1: Math.min(width - 1, Math.ceil(g.center.x + g.rx + 4)),
    y0: Math.max(0, Math.floor(g.center.y - g.ry - 4)),
    y1: Math.min(height - 1, Math.ceil(g.center.y + g.ry + 4)),
  };
  const { mask, w } = lipMask(landmarks, width, height, g, box);

  // Reflejo: centro del labio inferior (entre la abertura y el borde de abajo).
  const point = (i: number) => moved(g, { x: landmarks[i].x * width, y: landmarks[i].y * height });
  const inner = point(LOWER_INNER);
  const outer = point(BOTTOM);
  const spot = { x: (inner.x + outer.x) / 2, y: inner.y * 0.45 + outer.y * 0.55 };
  const spotW = g.mouthWidth * 0.2;
  const spotH = Math.max(2, Math.hypot(outer.x - inner.x, outer.y - inner.y) * 0.3);

  for (let y = box.y0; y <= box.y1; y++) {
    for (let x = box.x0; x <= box.x1; x++) {
      const m = mask[(y - box.y0) * w + (x - box.x0)];
      if (m <= 0) continue;
      const o = (y * width + x) * 4;
      const luma = 0.299 * out[o] + 0.587 * out[o + 1] + 0.114 * out[o + 2];
      const dx = x - spot.x;
      const dy = y - spot.y;
      const du = dx * g.cos + dy * g.sin;
      const dv = -dx * g.sin + dy * g.cos;
      const shine = Math.exp(-2.2 * ((du / spotW) ** 2 + (dv / spotH) ** 2)) * 0.3 * strength;
      for (let c = 0; c < 3; c++) {
        // Más color (hidratado) y un reflejo claro encima.
        let value = luma + (out[o + c] - luma) * (1 + 0.2 * strength * m);
        value += (255 - value) * shine * m;
        out[o + c] = value;
      }
    }
  }
  return out;
}

/** Agranda los labios y les da brillo; devuelve un canvas nuevo. */
export function plumpLips(canvas: HTMLCanvasElement, landmarks: Point[], volume = LIP_VOLUME, gloss = LIP_GLOSS) {
  const out = document.createElement("canvas");
  out.width = canvas.width;
  out.height = canvas.height;
  const ctx = out.getContext("2d", { willReadFrequently: true });
  const source = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !source) throw new Error("canvas");
  const image = source.getImageData(0, 0, canvas.width, canvas.height);
  const warped = warpLips(image.data, canvas.width, canvas.height, landmarks, volume);
  const data = glossLips(warped, canvas.width, canvas.height, landmarks, volume, gloss);
  ctx.putImageData(new ImageData(data, canvas.width, canvas.height), 0, 0);
  return out;
}
