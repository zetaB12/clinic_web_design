// Opciones de tratamiento que se muestran tras una simulación.
//
// BORRADOR pendiente de aprobación del doctor de la clínica. La IA no elige ni
// receta tratamientos: esta tabla la define y la aprueba el equipo médico.
// Cada `slug` debe existir en src/data/treatments.ts (catálogo validado) y no
// se escribe aquí ninguna descripción propia: el texto sale del catálogo.
import type { RegionId } from "../lib/studio/regions";

/**
 * Pasa a `true` solo cuando el doctor apruebe la tabla de abajo.
 * Mientras sea `false`, el sitio publicado no muestra tratamientos y solo
 * ofrece agendar una valoración (en `npm run dev` sí se ven, para revisarlos).
 */
export const APROBADO_POR_DOCTOR = false;

export const TREATMENT_OPTIONS: Record<RegionId, string[]> = {
  frente: ["toxina-botulinica"],
  ojeras: ["acido-hialuronico"],
  nariz: [],
  labios: ["acido-hialuronico"],
  mejillas: ["acido-hialuronico"],
  mandibula: ["acido-hialuronico", "toxina-botulinica"],
  piel: ["pink-glow", "limpieza-facial"],
};

export const OPTIONS_TEXT = {
  title: "Opciones para conversar en tu valoración",
  lead:
    "Estas son opciones de nuestro catálogo relacionadas con las zonas que elegiste. " +
    "No son una recomendación: solo un profesional puede evaluar tu caso y decidir si alguna es adecuada para ti.",
  none:
    "Para las zonas que elegiste, la mejor opción se define en una valoración con un profesional.",
  zones: "Zonas",
  view: "Ver tratamiento",
  cta: "Agendar valoración por WhatsApp",
  privacy: "Tu foto no se envía por WhatsApp.",
};
