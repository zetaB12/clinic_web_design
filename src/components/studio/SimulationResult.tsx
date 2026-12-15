import BeforeAfterSlider from "../BeforeAfterSlider";
import type { Simulation } from "../../lib/studio/simulate";

export default function SimulationResult({
  simulation,
  onAdjust,
  onRestart,
}: {
  simulation: Simulation;
  onAdjust: () => void;
  onRestart: () => void;
}) {
  return (
    <div className="st-card">
      <h2 tabIndex={-1}>Tu simulación</h2>
      <div className="st-compare" style={{ "--ar": simulation.ratio } as React.CSSProperties}>
        <BeforeAfterSlider
          before={simulation.before}
          after={simulation.after}
          alt="tu rostro"
          beforeLabel="ORIGINAL"
          afterLabel="SIMULACIÓN"
        />
      </div>
      <p className="st-note">
        <strong>Simulación ilustrativa</strong> generada con inteligencia artificial. No es un
        resultado médico ni una garantía. Cualquier procedimiento requiere la valoración de un
        profesional.
      </p>
      <div className="st-actions">
        <button type="button" className="btn" onClick={onAdjust}>
          Probar otras zonas
        </button>
        <button type="button" className="btn outline" onClick={onRestart}>
          Usar otra foto
        </button>
      </div>
    </div>
  );
}
