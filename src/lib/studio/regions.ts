// Mapa de zonas sobre la malla facial de MediaPipe (468 puntos + 10 de iris).
// Son contornos ilustrativos para elegir zonas, no un análisis de la piel.
// "right"/"left" son los de la persona: su derecha se ve a la izquierda de la foto.

/** Contorno cerrado, como lista ordenada de índices de la malla. */
export type Polygon = number[];

/** Borde exterior del rostro, desde el centro superior. */
const FACE_OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];

// Frente (aproximada: la malla no conoce la línea del cabello).
// Borde superior del óvalo y, de vuelta, el borde superior de las cejas.
const FOREHEAD = [54, 103, 67, 109, 10, 338, 297, 332, 284, 300, 293, 334, 296, 336, 9, 107, 66, 105, 63, 70];

// Ojera (aproximada): banda bajo el ojo, del borde del párpado inferior al arco de abajo.
// No incluye el párpado superior ni el ojo abierto.
const RIGHT_UNDER_EYE = [33, 7, 163, 144, 145, 153, 154, 155, 133, 244, 233, 232, 231, 230, 229, 228, 31];
const LEFT_UNDER_EYE = [263, 249, 390, 373, 374, 380, 381, 382, 362, 464, 453, 452, 451, 450, 449, 448, 261];

// Contorno del ojo abierto (se excluye de "Piel").
const RIGHT_EYE = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
const LEFT_EYE = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466];

// Nariz: del entrecejo, por los laterales y las aletas, hasta la base.
const NOSE = [168, 193, 122, 196, 174, 198, 209, 129, 64, 98, 97, 2, 326, 327, 294, 358, 429, 420, 399, 419, 351, 417];

// Labios: entre el contorno exterior y el interior, sin los dientes.
const UPPER_LIP = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191, 78];
const LOWER_LIP = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95, 78];
export const LIPS_OUTER = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];

/** Borde interior de los labios (la abertura de la boca). */
export const LIPS_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];

// Mejillas: del pómulo al costado de la boca.
const RIGHT_CHEEK = [116, 117, 118, 119, 100, 142, 203, 206, 216, 212, 214, 192, 213, 147, 123];
const LEFT_CHEEK = [345, 346, 347, 348, 329, 371, 423, 426, 436, 432, 434, 416, 433, 376, 352];

// Mandíbula: banda entre el borde inferior del óvalo y una línea interior.
const JAWLINE = [132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361, 435, 367, 364, 394, 395, 369, 396, 175, 171, 140, 170, 169, 135, 138, 215];

export const REGION_OPTIONS = [
  { id: "frente", label: "Frente", polygons: [FOREHEAD], holes: [] },
  { id: "ojeras", label: "Ojeras", polygons: [RIGHT_UNDER_EYE, LEFT_UNDER_EYE], holes: [] },
  { id: "nariz", label: "Nariz", polygons: [NOSE], holes: [] },
  { id: "labios", label: "Labios", polygons: [UPPER_LIP, LOWER_LIP], holes: [] },
  { id: "mejillas", label: "Mejillas", polygons: [RIGHT_CHEEK, LEFT_CHEEK], holes: [] },
  { id: "mandibula", label: "Mandíbula", polygons: [JAWLINE], holes: [] },
  // Piel es una selección de todo el rostro, sin ojos ni labios.
  { id: "piel", label: "Piel", polygons: [FACE_OVAL], holes: [RIGHT_EYE, LEFT_EYE, LIPS_OUTER] },
] as const satisfies readonly {
  id: string;
  label: string;
  polygons: Polygon[];
  holes: Polygon[];
}[];

export type RegionId = (typeof REGION_OPTIONS)[number]["id"];
