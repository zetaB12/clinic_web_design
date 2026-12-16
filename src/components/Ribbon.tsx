import "../assets/ribbon.css";

const PHRASE = "Realzamos tu belleza sin cambiar tu esencia";

/** Cinta en movimiento. Dos mitades iguales: al recorrer una, el bucle no se nota. */
export default function Ribbon() {
  const half = (
    <div className="ribbon-half">
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i}>{PHRASE}</span>
      ))}
    </div>
  );
  return (
    <div className="ribbon" id="cinta">
      <p className="sr">{PHRASE}</p>
      <div className="ribbon-track" aria-hidden="true">
        {half}
        {half}
      </div>
    </div>
  );
}
