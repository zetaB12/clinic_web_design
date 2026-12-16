import { SparkleIcon } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { bookingHref } from "../data/contact";
import { TREATMENTS } from "../data/treatments";
import "../assets/treatments.css";

export default function TreatmentsCarousel() {
  return (
    <section className="tx" id="tratamientos" aria-labelledby="tx-title">
      <div className="tx-wrap">
        <header className="tx-head">
          <p className="tx-eyebrow">TRATAMIENTOS DESTACADOS</p>
          <h2 id="tx-title">Tratamientos diseñados para ti</h2>
          <span className="tx-rule" aria-hidden="true" />
          <p className="tx-sub">
            Procedimientos médicos pensados para realzar tu belleza natural, con
            precisión y cuidado personalizado.
          </p>
        </header>

        <ul className="tx-grid">
          {TREATMENTS.map((t) => (
            <li key={t.slug}>
              <Link className="tx-card" to={`/tratamientos/${t.slug}`}>
                {t.image ? (
                  <img
                    src={t.image}
                    alt=""
                    style={{
                      objectPosition: t.pos,
                      ["--o" as string]: t.pos,
                      ["--z" as string]: t.zoom ?? 1,
                    }}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="tx-ph" aria-hidden="true">
                    <SparkleIcon size={40} weight="thin" />
                  </span>
                )}
                <span className="tx-info">
                  <span className="tx-brand" aria-hidden="true">Rejuvena</span>
                  <h3>{t.name}</h3>
                  <span className="tx-more" aria-hidden="true">
                    Ver tratamiento →
                  </span>
                </span>
              </Link>
            </li>
          ))}
          <li>
            <a className="tx-card" href={bookingHref} target="_blank" rel="noopener noreferrer">
              <img src={`${import.meta.env.BASE_URL}image/nosotros-2.webp`} alt="" loading="lazy" decoding="async" />
              <span className="tx-info">
                <span className="tx-brand">¿No sabes cuál elegir?</span>
                <h3>Agenda tu valoración</h3>
                <span className="tx-more" aria-hidden="true">
                  Escribir por WhatsApp →
                </span>
              </span>
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
