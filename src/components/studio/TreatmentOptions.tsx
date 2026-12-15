import { Link } from "react-router-dom";
import { WhatsappLogoIcon } from "@phosphor-icons/react";
import { studioMessage, whatsappHref } from "../../data/contact";
import { APROBADO_POR_DOCTOR, OPTIONS_TEXT, TREATMENT_OPTIONS } from "../../data/studioTreatments";
import { findTreatment } from "../../data/treatments";
import { REGION_OPTIONS, type RegionId } from "../../lib/studio/regions";

const labelOf = (id: RegionId) => REGION_OPTIONS.find((r) => r.id === id)?.label ?? id;

/** Opciones del catálogo y botón de WhatsApp. No recomienda ni receta nada. */
export default function TreatmentOptions({ regions }: { regions: RegionId[] }) {
  const listed = APROBADO_POR_DOCTOR || import.meta.env.DEV;

  // Un tratamiento puede servir a varias zonas: se muestra una sola vez.
  const options = new Map<string, RegionId[]>();
  if (listed) {
    for (const region of regions)
      for (const slug of TREATMENT_OPTIONS[region]) options.set(slug, [...(options.get(slug) ?? []), region]);
  }
  const items = [...options].flatMap(([slug, zones]) => {
    const treatment = findTreatment(slug);
    return treatment ? [{ treatment, zones }] : [];
  });

  return (
    <section className="st-card st-options" aria-labelledby="st-options-title">
      <h2 id="st-options-title">{OPTIONS_TEXT.title}</h2>
      {listed && (
        <>
          <p>{items.length ? OPTIONS_TEXT.lead : OPTIONS_TEXT.none}</p>
          {items.length > 0 && (
            <ul className="st-option-list">
              {items.map(({ treatment, zones }) => (
                <li key={treatment.slug}>
                  <h3>{treatment.name}</h3>
                  <p>{treatment.description}</p>
                  <p className="st-option-zones">
                    {OPTIONS_TEXT.zones}: {zones.map(labelOf).join(", ")}
                  </p>
                  <Link className="st-option-link" to={`/tratamientos/${treatment.slug}`}>
                    {OPTIONS_TEXT.view} <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {!listed && <p>{OPTIONS_TEXT.none}</p>}
      <a
        className="btn"
        href={whatsappHref(studioMessage(regions.map(labelOf)))}
        target="_blank"
        rel="noopener noreferrer"
      >
        <WhatsappLogoIcon size={18} aria-hidden="true" /> {OPTIONS_TEXT.cta}
      </a>
      <p className="st-note">{OPTIONS_TEXT.privacy}</p>
    </section>
  );
}
