// Instrucciones de edición. Se arman solo en el servidor a partir de las zonas
// elegidas: el navegador nunca envía texto libre.
// Los cambios describen una mejora estética moderada, sin afirmar tratamientos
// ni condiciones médicas.
import type { RegionId } from "../src/lib/studio/regions.ts";

const CHANGE: Record<RegionId, string> = {
  frente: "forehead: gently soften horizontal expression lines",
  ojeras: "under-eye area only (the skin just below the lower eyelid): clearly reduce the brown or dark pigmented circles and the shadow in the tear trough so the skin there matches the colour of the surrounding cheek skin, as after a skin-brightening and tear-trough filler treatment. Keep natural skin texture and fine detail. The eyes must stay exactly as in the original: same size, same opening, same eyelids, lashes, iris, gaze and sharpness; do not blur, shrink or reshape them",
  nariz: "nose: a very subtle refinement of the contour; keep its size and character",
  labios: "lips: the SAME lips of this person, only subtly fuller, like a light hyaluronic acid lip filler (about 15 to 20 percent more volume, mostly in the body of the lips), smoother and slightly more hydrated. Keep the exact lip shape, cupid's bow, mouth width, mouth position, lip colour, texture and the way the mouth is open or closed; do not redraw or replace the lips with different ones",
  mejillas: "cheeks: a subtle, natural volume and smoother texture",
  mandibula: "jawline: a slightly more defined contour",
  piel: "facial skin: more even tone and smoother texture while keeping visible pores, freckles and moles",
};

export function buildPrompt(regions: RegionId[]) {
  return [
    "Edit this photograph of an adult's face to create a moderate, realistic illustrative aesthetic simulation.",
    "Change only the following areas, indicated by the mask:",
    ...regions.map((r) => `- ${CHANGE[r]}`),
    "This is an edit of the existing pixels, not a new picture: reuse the person's own features in the listed areas and only adjust them slightly.",
    "Keep the person's identity, age, expression, head pose, framing, lighting, colour balance, hair, eyebrows, clothing and background exactly as in the original.",
    "The result must stay aligned pixel for pixel with the original. No makeup, no filters, no retouching outside the listed areas.",
  ].join("\n");
}
