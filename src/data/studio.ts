// Textos y límites de REJUVENA AI Studio. Los textos de consentimiento y avisos
// deben revisarse con un profesional legal peruano antes del lanzamiento.
import type { FileErrorCode } from "../lib/studio/imageInput";
import type { GuideHint, QualityIssue, QualityThresholds } from "../lib/studio/photoQuality";

export const FILE_LIMITS = {
  maxBytes: 15 * 1024 * 1024,
  /** Lado mayor de la copia de trabajo (px). */
  maxSide: 1600,
};

export const QUALITY: QualityThresholds = {
  minImageSide: 480,
  minFaceRatio: 0.3,
  minFacePx: 200,
  maxYaw: 20,
  maxPitch: 20,
  maxRoll: 15,
  minBrightness: 60,
  maxBrightness: 215,
};

export const ISSUE_TEXT: Record<QualityIssue, string> = {
  "no-face": "No encontramos un rostro. Usa una foto de frente, con la cara completa y despejada.",
  "many-faces": "Hay más de una persona en la foto. Usa una donde solo aparezca tu rostro.",
  "low-resolution": "La foto es muy pequeña. Usa una imagen de mayor resolución.",
  "face-small": "Tu rostro se ve muy lejos. Acércate a la cámara.",
  "face-cut": "Parte del rostro queda fuera de la foto. Céntralo por completo.",
  turned: "Mira de frente a la cámara, sin girar ni inclinar la cabeza.",
  dark: "La foto está muy oscura. Busca una luz pareja frente a ti.",
  bright: "La foto tiene demasiada luz. Evita el sol directo o el flash.",
};

/** Avisos en vivo mientras la persona se coloca frente a la cámara. */
export const GUIDE_TEXT: Record<GuideHint, string> = {
  "no-face": "Coloca tu rostro dentro del óvalo.",
  "many-faces": "Solo debe aparecer una persona.",
  far: "Acércate un poco.",
  close: "Aléjate un poco.",
  "off-center": "Centra tu rostro en el óvalo.",
  turned: "Mira de frente, sin inclinar la cabeza.",
  ok: "Perfecto. Toma la foto.",
};

export const FILE_ERROR_TEXT: Record<FileErrorCode, string> = {
  "too-large": "El archivo supera los 15 MB. Elige una foto más liviana.",
  unsupported: "Formato no admitido. Usa una foto JPG, PNG, WebP o HEIC.",
  "heic-failed": "No pudimos abrir la foto HEIC. Guárdala como JPG e inténtalo de nuevo.",
  unreadable: "No pudimos leer la imagen. Puede estar dañada; prueba con otra.",
};

export const CAMERA_ERROR_TEXT = {
  denied:
    "No tenemos permiso para usar la cámara. Actívalo en los ajustes del navegador o sube una foto.",
  unavailable: "No encontramos una cámara disponible. Puedes subir una foto.",
  busy: "La cámara está siendo usada por otra aplicación. Ciérrala e inténtalo de nuevo.",
  unsupported: "Este navegador no permite usar la cámara aquí. Puedes subir una foto.",
  unknown: "No pudimos iniciar la cámara. Inténtalo de nuevo o sube una foto.",
};

export const MODEL_ERROR_TEXT =
  "No pudimos cargar el analizador facial. Revisa tu conexión e inténtalo de nuevo.";
