import { useEffect, useRef, useState } from "react";
import ConsentStep from "./ConsentStep";
import PhotoSource from "./PhotoSource";
import CameraCapture from "./CameraCapture";
import FaceCanvas from "./FaceCanvas";
import RegionSelector from "./RegionSelector";
import SimulationConsent from "./SimulationConsent";
import SimulationProgress from "./SimulationProgress";
import TreatmentOptions from "./TreatmentOptions";
import SimulationResult from "./SimulationResult";
import { useSeo } from "../../hooks/useSeo";
import { FILE_ERROR_TEXT, FILE_LIMITS, ISSUE_TEXT, MODEL_ERROR_TEXT, QUALITY, SIM_ERROR_TEXT } from "../../data/studio";
import { getConfig, SimError, type StudioConfig } from "../../lib/studio/api";
import { simulate, type Simulation } from "../../lib/studio/simulate";
import { loadFaceLandmarker, releaseFaceLandmarker } from "../../lib/studio/faceLandmarker";
import { loadPhoto, PhotoError, type Photo } from "../../lib/studio/imageInput";
import { checkQuality, faceBrightness, type Point } from "../../lib/studio/photoQuality";
import type { RegionId } from "../../lib/studio/regions";
import { SITE_NAME } from "../../data/site";
import "../../assets/studio.css";

type Face = { photo: HTMLCanvasElement; landmarks: Point[] };

type Step =
  | { name: "consent" }
  | { name: "source" }
  | { name: "camera" }
  | { name: "working" }
  | { name: "problem"; messages: string[] }
  | { name: "regions"; face: Face }
  | { name: "permission"; face: Face; error?: string }
  | { name: "simulating"; face: Face }
  | { name: "result"; face: Face; simulation: Simulation };

export default function Studio() {
  const [step, setStep] = useState<Step>({ name: "consent" });
  const [selected, setSelected] = useState<RegionId[]>([]);
  const [showPoints, setShowPoints] = useState(false);
  const [slow, setSlow] = useState(false);
  const root = useRef<HTMLElement>(null);
  const [config, setConfig] = useState<StudioConfig>({ enabled: false });
  const [accessCode, setAccessCode] = useState("");
  const request = useRef<AbortController>(null);
  // Descarta resultados de un análisis anterior o de una página ya cerrada.
  const run = useRef(0);

  useSeo({
    title: `REJUVENA AI Studio | ${SITE_NAME}`,
    description: "Explora las zonas de tu rostro con una foto procesada en tu dispositivo.",
    path: "/studio",
    noindex: true, // oculto hasta validarlo y revisar los textos legales
  });

  useEffect(
    () => () => {
      run.current++;
      request.current?.abort();
      releaseFaceLandmarker();
    },
    [],
  );

  useEffect(() => {
    void getConfig().then(setConfig);
  }, []);

  // Al cambiar de paso, el foco pasa a su título (lectores de pantalla y teclado).
  useEffect(() => {
    if (step.name === "consent") return;
    root.current?.querySelector<HTMLElement>(".st-card h2")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step.name]);

  useEffect(() => {
    if (step.name !== "working") return;
    const timer = setTimeout(() => setSlow(true), 8000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [step.name]);

  const analyze = async (getPhoto: () => Promise<Photo> | Photo) => {
    const id = ++run.current;
    setStep({ name: "working" });
    const fail = (...messages: string[]) => {
      if (id === run.current) setStep({ name: "problem", messages });
    };

    let photo: Photo;
    try {
      photo = await getPhoto();
    } catch (e) {
      return fail(FILE_ERROR_TEXT[e instanceof PhotoError ? e.code : "unreadable"]);
    }

    try {
      const detector = await loadFaceLandmarker();
      if (id !== run.current) return;
      const { faceLandmarks, facialTransformationMatrixes } = detector.detect(photo.canvas);
      const issues = checkQuality(
        {
          faces: faceLandmarks,
          matrix: facialTransformationMatrixes[0]?.data,
          sourceWidth: photo.sourceWidth,
          sourceHeight: photo.sourceHeight,
          width: photo.canvas.width,
          height: photo.canvas.height,
          brightness: faceLandmarks[0] && faceBrightness(photo.canvas, faceLandmarks[0]),
        },
        QUALITY,
      );
      if (issues.length) return fail(...issues.map((i) => ISSUE_TEXT[i]));
      setSelected([]);
      setStep({ name: "regions", face: { photo: photo.canvas, landmarks: faceLandmarks[0] } });
    } catch {
      fail(MODEL_ERROR_TEXT);
    }
  };

  const createSimulation = async (face: Face, turnstile: string) => {
    const id = ++run.current;
    request.current = new AbortController();
    setStep({ name: "simulating", face });
    try {
      const simulation = await simulate({
        ...face,
        regions: selected,
        accessCode,
        turnstile,
        signal: request.current.signal,
      });
      if (id === run.current) setStep({ name: "result", face, simulation });
    } catch (e) {
      const code = e instanceof SimError ? e.code : "provider";
      if (id === run.current) setStep({ name: "permission", face, error: SIM_ERROR_TEXT[code] });
    }
  };

  const toRegions = (face: Face) => {
    run.current++;
    request.current?.abort();
    setStep({ name: "regions", face });
  };

  const restart = () => {
    run.current++;
    request.current?.abort();
    setStep({ name: "source" });
  };

  return (
    <main className="studio" id="main" ref={root}>
      <header className="st-head">
        <p className="eyebrow">REJUVENA AI Studio</p>
        <h1>Explora tu rostro</h1>
      </header>

      {step.name === "consent" && (
        <ConsentStep
          onAccept={() => {
            // Se adelanta la descarga; si falla, se reintenta al analizar.
            loadFaceLandmarker().catch(() => {});
            setStep({ name: "source" });
          }}
        />
      )}

      {step.name === "source" && (
        <PhotoSource
          onCamera={() => setStep({ name: "camera" })}
          onFile={(file) => void analyze(() => loadPhoto(file, FILE_LIMITS))}
        />
      )}

      {step.name === "camera" && (
        <CameraCapture onCapture={(photo) => void analyze(() => photo)} onCancel={restart} />
      )}

      {step.name === "working" && (
        <div className="st-card" role="status">
          <h2 tabIndex={-1}>Analizando tu foto…</h2>
          <div className="st-spinner" aria-hidden="true" />
          {slow && <p>La conexión está lenta. La primera carga puede tardar un poco más.</p>}
          <button type="button" className="btn outline" onClick={restart}>
            Cancelar
          </button>
        </div>
      )}

      {step.name === "problem" && (
        <div className="st-card">
          <h2 tabIndex={-1}>Probemos otra vez</h2>
          <ul className="st-alert" role="alert">
            {step.messages.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <button type="button" className="btn" onClick={restart}>
            Elegir otra foto
          </button>
        </div>
      )}

      {step.name === "regions" && (
        <div className="st-card wide">
          <h2 tabIndex={-1}>Elige tus zonas</h2>
          <div className="st-result">
            <FaceCanvas
              photo={step.face.photo}
              landmarks={step.face.landmarks}
              selected={selected}
              showPoints={showPoints}
            />
            <div className="st-side">
              <RegionSelector selected={selected} onChange={setSelected} />
              <label className="st-check">
                <input type="checkbox" checked={showPoints} onChange={(e) => setShowPoints(e.target.checked)} />
                <span>Mostrar puntos faciales</span>
              </label>
              <p className="st-note">
                Las zonas son aproximadas y solo sirven de guía. No es un análisis
                de tu piel ni un diagnóstico.
              </p>
              {config.enabled ? (
                <button
                  type="button"
                  className="btn"
                  disabled={!selected.length}
                  onClick={() => setStep({ name: "permission", face: step.face })}
                >
                  Ver simulación
                </button>
              ) : (
                <p className="st-note">La simulación ilustrativa no está disponible por ahora.</p>
              )}
              <button type="button" className="btn outline" onClick={restart}>
                Usar otra foto
              </button>
            </div>
          </div>
        </div>
      )}
      {step.name === "permission" && (
        <SimulationConsent
          siteKey={config.turnstileSiteKey!}
          accessCode={accessCode}
          error={step.error}
          onAccessCode={setAccessCode}
          onAccept={(turnstile) => void createSimulation(step.face, turnstile)}
          onCancel={() => toRegions(step.face)}
        />
      )}

      {step.name === "simulating" && (
        <div className="st-card" role="status">
          <h2 tabIndex={-1}>Creando tu simulación…</h2>
          <SimulationProgress />
          <p>Puede tardar hasta dos minutos. No cierres esta página.</p>
          <button type="button" className="btn outline" onClick={() => toRegions(step.face)}>
            Cancelar
          </button>
        </div>
      )}

      {step.name === "result" && (
        <>
          <SimulationResult
            simulation={step.simulation}
            onAdjust={() => toRegions(step.face)}
            onRestart={restart}
          />
          <TreatmentOptions regions={selected} />
        </>
      )}
    </main>
  );
}
