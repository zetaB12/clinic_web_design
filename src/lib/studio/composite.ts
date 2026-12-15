// El modelo trata la máscara solo como guía: sobre la foto original se pegan
// únicamente las zonas elegidas, tras comprobar que el resultado sigue alineado.
import { newCanvas } from "./editRequest.ts";
import type { Point } from "./photoQuality.ts";

// Ojos, entrecejo, frente y laterales: no deben moverse con ninguna zona.
const ANCHORS = [33, 133, 362, 263, 168, 10, 234, 454];
const MAX_SHIFT = 0.04;

export function isAligned(before: Point[], after: Point[], width: number, height: number) {
  const distance = (a: Point, b: Point) => Math.hypot((a.x - b.x) * width, (a.y - b.y) * height);
  const faceWidth = distance(before[234], before[454]);
  const mean = ANCHORS.reduce((sum, i) => sum + distance(before[i], after[i]), 0) / ANCHORS.length;
  return mean <= faceWidth * MAX_SHIFT;
}

export function composite(base: HTMLCanvasElement, result: CanvasImageSource, blend: HTMLCanvasElement) {
  const { width, height } = base;
  const layer = newCanvas(width, height);
  layer.ctx.drawImage(result, 0, 0, width, height);
  layer.ctx.globalCompositeOperation = "destination-in";
  layer.ctx.drawImage(blend, 0, 0);

  const out = newCanvas(width, height);
  out.ctx.drawImage(base, 0, 0);
  out.ctx.drawImage(layer.canvas, 0, 0);
  return out.canvas;
}
