import { useEffect, useState } from "react";

// El proveedor no informa avance real. La barra es una estimación por tiempo:
// sube rápido al inicio, se frena cerca del final y nunca llega al 100 % hasta
// que la simulación termina.
const STAGES = [
  { from: 0, text: "Preparando tu foto y las zonas elegidas" },
  { from: 6, text: "Enviando de forma segura al servicio de simulación" },
  { from: 15, text: "Creando la simulación de las zonas elegidas" },
  { from: 50, text: "Afinando los detalles para un resultado natural" },
  { from: 90, text: "Está tardando más de lo normal, pero sigue en proceso" },
];
const EXPECTED_SECONDS = 45;
const MAX_PERCENT = 95;

export default function SimulationProgress() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 500);
    return () => clearInterval(timer);
  }, []);

  const percent = Math.round(MAX_PERCENT * (1 - Math.exp(-seconds / (EXPECTED_SECONDS / 2))));
  const stage = STAGES.reduce((current, s) => (seconds >= s.from ? s : current), STAGES[0]);

  return (
    <div className="st-progress">
      <div
        className="st-bar"
        role="progressbar"
        aria-label="Avance estimado de la simulación"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <p className="st-progress-meta">
        <span>{percent}% aprox.</span>
        <span>{seconds} s</span>
      </p>
      <p className="st-progress-stage" aria-live="polite">
        {stage.text}…
      </p>
    </div>
  );
}
