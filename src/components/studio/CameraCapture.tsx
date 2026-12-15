import { useEffect, useState } from "react";
import { useCamera } from "../../hooks/useCamera";
import { CAMERA_ERROR_TEXT, FILE_LIMITS, GUIDE_TEXT, QUALITY } from "../../data/studio";
import { loadFaceLandmarker } from "../../lib/studio/faceLandmarker";
import { guideHint, guideOval, type GuideHint } from "../../lib/studio/photoQuality";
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

  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [hint, setHint] = useState<GuideHint | null>(null);

  // Revisa la posición del rostro unas 4 veces por segundo. Si el analizador no
  // carga, queda el óvalo y se puede tomar la foto igual.
  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    loadFaceLandmarker()
      .then((detector) => {
        const check = () => {
          const el = video.current;
          if (!active || !el) return;
          if (el.videoWidth) {
            // El tamaño puede cambiar al girar el teléfono.
            const { videoWidth: w, videoHeight: h } = el;
            setSize((s) => (s?.w === w && s.h === h ? s : { w, h }));
            const r = detector.detect(el);
            setHint(guideHint(r.faceLandmarks, r.facialTransformationMatrixes[0]?.data, w, h, QUALITY));
          }
          timer = setTimeout(check, 250);
        };
        check();
      })
      .catch(() => {});
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ready, video]);

  const oval = size && guideOval(size.w, size.h);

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
        <p className="st-hint" role="status">
          {!ready ? "Iniciando la cámara…" : GUIDE_TEXT[hint ?? "no-face"]}
        </p>
      )}
      <div
        className="st-video"
        hidden={!!error}
        style={size ? ({ "--ar": size.w / size.h } as React.CSSProperties) : undefined}
      >
        <video
          ref={video}
          playsInline
          muted
          autoPlay
          aria-label="Vista previa de la cámara"
          onLoadedMetadata={(e) => setSize({ w: e.currentTarget.videoWidth, h: e.currentTarget.videoHeight })}
          onResize={(e) => setSize({ w: e.currentTarget.videoWidth, h: e.currentTarget.videoHeight })}
        />
        {size && oval && (
          <svg
            className={`st-guide${hint === "ok" ? " is-ok" : ""}`}
            viewBox={`0 0 ${size.w} ${size.h}`}
            aria-hidden="true"
          >
            {/* Oscurece lo que queda fuera del óvalo. */}
            <path
              className="st-guide-shade"
              fillRule="evenodd"
              d={`M0 0H${size.w}V${size.h}H0Z M${oval.cx - oval.rx} ${oval.cy}a${oval.rx} ${oval.ry} 0 1 0 ${oval.rx * 2} 0a${oval.rx} ${oval.ry} 0 1 0 ${-oval.rx * 2} 0Z`}
            />
            <ellipse className="st-guide-line" {...oval} />
          </svg>
        )}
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
