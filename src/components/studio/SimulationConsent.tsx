import { useState } from "react";
import Turnstile from "./Turnstile";

// Texto pendiente de revisión legal antes del lanzamiento.
export default function SimulationConsent({
  siteKey,
  accessCode,
  error,
  onAccessCode,
  onAccept,
  onCancel,
}: {
  siteKey: string;
  accessCode: string;
  error?: string;
  onAccessCode: (code: string) => void;
  onAccept: (turnstile: string) => void;
  onCancel: () => void;
}) {
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState("");

  return (
    <div className="st-card">
      <h2 tabIndex={-1}>Permiso para simular</h2>
      {error && <p className="st-alert" role="alert">{error}</p>}
      <p>Para crear la simulación, tu foto <strong>saldrá de tu dispositivo</strong>:</p>
      <ul className="st-tips">
        <li>Se envía un recorte de tu rostro a OpenAI, un proveedor en el extranjero, a través de nuestro servidor.</li>
        <li>REJUVENA no guarda la foto ni el resultado.</li>
        <li>
          OpenAI puede conservarlos hasta 30 días para controlar abusos, o más si sus sistemas
          los marcan como contenido prohibido. Por defecto no los usa para entrenar sus modelos.
        </li>
      </ul>
      <p>
        El resultado es una ilustración generada por inteligencia artificial. No garantiza
        lo que lograría un tratamiento ni reemplaza la valoración médica.
      </p>
      <label className="st-check">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Autorizo este envío y tratamiento de mi foto.</span>
      </label>
      <label className="st-field">
        <span>Código de acceso (versión de prueba)</span>
        <input type="password" value={accessCode} autoComplete="off" onChange={(e) => onAccessCode(e.target.value)} />
      </label>
      <Turnstile siteKey={siteKey} onToken={setToken} />
      <div className="st-actions">
        <button type="button" className="btn" disabled={!consent || !accessCode || !token} onClick={() => onAccept(token)}>
          Crear simulación
        </button>
        <button type="button" className="btn outline" onClick={onCancel}>
          Volver
        </button>
      </div>
    </div>
  );
}
