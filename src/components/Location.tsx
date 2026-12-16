import { bookingHref } from "../data/contact";
import "../assets/location.css";

const ADDRESS = "Av. Los Ángeles 505, Trujillo 13008";
const QUERY = encodeURIComponent(`${ADDRESS}, Perú`);
const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${QUERY}`;
const EMBED_URL = `https://www.google.com/maps?q=${QUERY}&z=16&hl=es&output=embed`;

/** Ubicación y horario, con el mapa de Google a la vista (se carga al acercarse a la sección). */
export default function Location() {
  return (
    <section className="lc" id="ubicacion" aria-labelledby="lc-title">
      <div className="lc-grid">
        <div className="lc-info">
          <p className="lc-eyebrow">Ubicación</p>
          <h2 id="lc-title">Visita nuestro centro médico</h2>
          <dl>
            <div>
              <dt>Dirección</dt>
              <dd>{ADDRESS}</dd>
            </div>
            <div>
              <dt>Horario de atención</dt>
              <dd>Lunes a sábado, de 9:00 a 19:00</dd>
            </div>
          </dl>
          <div className="lc-actions">
            <a className="btn" href={MAPS_URL} target="_blank" rel="noopener noreferrer">
              Ver en Google Maps
            </a>
            <a className="btn" href={bookingHref} target="_blank" rel="noopener noreferrer">
              Escribir por WhatsApp
            </a>
          </div>
        </div>
        <div className="lc-map">
          <iframe
            title="Mapa de la ubicación de REJUVENA"
            src={EMBED_URL}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>
    </section>
  );
}
