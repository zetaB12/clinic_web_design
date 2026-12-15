// Flujo completo de una simulación.
import { requestSimulation, SimError } from "./api.ts";
import { composite, isAligned } from "./composite.ts";
import { buildEditImages, newCanvas } from "./editRequest.ts";
import { loadFaceLandmarker } from "./faceLandmarker.ts";
import type { Point } from "./photoQuality.ts";
import { plumpLips } from "./lipsWarp.ts";
import type { RegionId } from "./regions.ts";

export type Simulation = { before: string; after: string; ratio: number };

export async function simulate(input: {
  photo: HTMLCanvasElement;
  landmarks: Point[];
  regions: RegionId[];
  accessCode: string;
  turnstile: string;
  signal: AbortSignal;
}): Promise<Simulation> {
  // Los labios se agrandan con geometría (sus mismos rasgos); la IA solo edita el resto.
  const wantsLips = input.regions.includes("labios");
  const aiRegions = input.regions.filter((r) => r !== "labios");
  const edit = buildEditImages(input.photo, input.landmarks, aiRegions);
  const before = edit.base.toDataURL("image/jpeg", 0.92);
  const finish = (picture: HTMLCanvasElement) => ({
    before,
    after: (wantsLips ? plumpLips(picture, edit.landmarks) : picture).toDataURL("image/jpeg", 0.92),
    ratio: edit.base.width / edit.base.height,
  });
  if (!aiRegions.length) return finish(edit.base);

  const url = await requestSimulation({ ...input, image: edit.base, mask: edit.mask });

  const result = new Image();
  result.src = url;
  await result.decode().catch(() => {
    throw new SimError("provider");
  });

  // No se muestra un resultado sin rostro, con varios o desplazado.
  const { width, height } = edit.base;
  const detector = await loadFaceLandmarker();
  const scaled = newCanvas(width, height);
  scaled.ctx.drawImage(result, 0, 0, width, height);
  const faces = detector.detect(scaled.canvas).faceLandmarks;
  if (faces.length !== 1 || !isAligned(edit.landmarks, faces[0], width, height)) throw new SimError("misaligned");

  return finish(composite(edit.base, scaled.canvas, edit.blend));
}
