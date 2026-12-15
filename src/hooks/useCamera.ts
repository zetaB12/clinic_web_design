import { useCallback, useEffect, useRef, useState } from "react";

export type CameraError = "denied" | "unavailable" | "busy" | "unsupported" | "unknown";

function toCameraError(e: unknown): CameraError {
  const name = e instanceof DOMException ? e.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "unavailable";
  if (name === "NotReadableError" || name === "AbortError") return "busy";
  return "unknown";
}

/** Cámara frontal. Se apaga siempre al desmontar. */
export function useCamera() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  // Cada arranque o parada invalida las solicitudes anteriores aún pendientes.
  const run = useRef(0);
  const [error, setError] = useState<CameraError | null>(null);
  const [ready, setReady] = useState(false);

  const stop = useCallback(() => {
    run.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setReady(false);
  }, []);

  const start = useCallback(async () => {
    stop();
    const id = run.current;
    setError(null);
    // mediaDevices solo existe en HTTPS (o localhost).
    if (!navigator.mediaDevices?.getUserMedia) return setError("unsupported");
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      const el = video.current;
      if (id !== run.current || !el) return media.getTracks().forEach((t) => t.stop());
      stream.current = media;
      el.srcObject = media;
      await el.play();
      if (id === run.current) setReady(true);
    } catch (e) {
      if (id !== run.current) return;
      stop();
      setError(toCameraError(e));
    }
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { video, ready, error, start, stop };
}
