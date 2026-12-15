import { useState } from "react";

// Texto pendiente de revisión legal antes del lanzamiento.
export default function ConsentStep({ onAccept }: { onAccept: () => void }) {
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);

  return (
    <div className="st-card">
      <h2 tabIndex={-1}>Antes de empezar</h2>
      <p>
        Vas a usar una foto de tu rostro, que es un dato personal. Para ubicar las
        zonas faciales la analizamos en tu propio dispositivo. Solo si después
        pides una simulación, y con un permiso aparte, se enviará un recorte a un
        proveedor externo. REJUVENA no la guarda.
      </p>
      <p>
        No es un diagnóstico médico ni reemplaza la valoración con un profesional.
      </p>
      <label className="st-check">
        <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
        <span>Declaro que soy mayor de 18 años.</span>
      </label>
      <label className="st-check">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Autorizo que mi foto se procese en este dispositivo para este fin.</span>
      </label>
      <button type="button" className="btn" disabled={!adult || !consent} onClick={onAccept}>
        Continuar
      </button>
    </div>
  );
}
