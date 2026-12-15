// Carga diferida de MediaPipe. La librería, el WASM y el modelo se sirven desde
// nuestro dominio. La versión queda fija en 0.10.35: las 1.x envían métricas de
// uso a Google y no permiten desactivarlo. Revisar antes de actualizar.
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import loaderUrl from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmUrl from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import nosimdLoaderUrl from "@mediapipe/tasks-vision/vision_wasm_nosimd_internal.js?url";
import nosimdWasmUrl from "@mediapipe/tasks-vision/vision_wasm_nosimd_internal.wasm?url";

const MODEL_URL = `${import.meta.env.BASE_URL}models/face_landmarker.task`;
const LOAD_TIMEOUT_MS = 90_000;

let pending: Promise<FaceLandmarker> | null = null;
let releaseTimer: ReturnType<typeof setTimeout> | undefined;

async function create() {
  const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const simd = await FilesetResolver.isSimdSupported();
  return FaceLandmarker.createFromOptions(
    {
      wasmLoaderPath: simd ? loaderUrl : nosimdLoaderUrl,
      wasmBinaryPath: simd ? wasmUrl : nosimdWasmUrl,
    },
    {
      baseOptions: { modelAssetPath: MODEL_URL },
      runningMode: "IMAGE",
      numFaces: 2,
      outputFacialTransformationMatrixes: true,
    },
  );
}

/** Carga (una sola vez) el detector. Si falla, el siguiente intento vuelve a empezar. */
export function loadFaceLandmarker(): Promise<FaceLandmarker> {
  clearTimeout(releaseTimer);
  if (!pending) {
    let timer: ReturnType<typeof setTimeout>;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("timeout")), LOAD_TIMEOUT_MS);
    });
    const attempt = Promise.race([create(), timeout]).finally(() => clearTimeout(timer));
    pending = attempt;
    attempt.catch(() => {
      if (pending === attempt) pending = null;
    });
  }
  return pending;
}

/** Libera el detector. Se aplaza un ciclo para no recrearlo si se vuelve a pedir enseguida. */
export function releaseFaceLandmarker() {
  clearTimeout(releaseTimer);
  releaseTimer = setTimeout(() => {
    const current = pending;
    pending = null;
    current?.then((l) => l.close()).catch(() => {});
  }, 0);
}
