import { useEffect } from "react";
import { useCamera } from "../../hooks/useCamera";
import { CAMERA_ERROR_TEXT, FILE_LIMITS } from "../../data/studio";
import { toCanvas, type Photo } from "../../lib/studio/imageInput";

export default function CameraCapture({
  onCapture,
  onCancel,
}: {
  onCapture: (photo: Photo) => void;
  onCancel: () => void;
}) {
  const { video, ready, error, start, stop } = useCamera();

  useEffect(() => {
    void start();
    return stop;
  }, [start, stop]);

  const capture = () => {
    const el = video.current;
    if (!el?.videoWidth) return;
    // Se captura sin efecto espejo: así se ve el rostro tal como es.
    const { videoWidth: w, videoHeight: h } = el;
    const photo = { canvas: toCanvas(el, w, h, FILE_LIMITS.maxSide), sourceWidth: w, sourceHeight: h };
    stop();
    onCapture(photo);
  };

  return (
    <div className="st-card">
      <h2 tabIndex={-1}>Cámara</h2>
      {error ? (
        <p className="st-alert" role="alert">{CAMERA_ERROR_TEXT[error]}</p>
      ) : (
        <p role="status">{ready ? "Centra tu rostro y mira de frente." : "Iniciando la cámara…"}</p>
      )}
      <div className="st-video" hidden={!!error}>
        <video ref={video} playsInline muted autoPlay aria-label="Vista previa de la cámara" />
      </div>
      <div className="st-actions">
        {error ? (
          <button type="button" className="btn" onClick={() => void start()}>
            Reintentar
          </button>
        ) : (
          <button type="button" className="btn" disabled={!ready} onClick={capture}>
            Tomar foto
          </button>
        )}
        <button type="button" className="btn outline" onClick={onCancel}>
          Volver
        </button>
      </div>
    </div>
  );
}
