export type Doctor = {
  name: string;
  role: string;
  /** Texto del lado izquierdo al seleccionar al médico. */
  bio: string;
  /** Texto corto de la ficha, bajo la foto. */
  summary: string;
  /** Ruta dentro de public/, p. ej. "image/equipo/jhordan.webp" (vertical, 4:5). */
  photo?: string;
  /** Tarjeta de ejemplo: solo se muestra en desarrollo, nunca en producción. */
  demo?: boolean;
};

const REAL: Doctor[] = [
  {
    name: "Dr. Jhordan Bolaños",
    role: "Equipo médico",
    bio: "En Rejuvena, cada tratamiento empieza con una valoración: escuchamos lo que buscas, evaluamos tu caso y te proponemos un plan a tu medida, con resultados naturales.",
    summary: "Medicina estética en Rejuvena, Trujillo.",
    photo: "image/equipo/jhordan.webp",
  },
];

// Solo en desarrollo: en el build de producción esta lista desaparece.
const DEMO: Doctor[] = import.meta.env.DEV
  ? [
  {
    name: "Nombre del médico 2",
    role: "Especialidad",
    bio: "Tarjeta de ejemplo. Aquí va la presentación del segundo médico: su especialidad, su formación y cómo atiende a sus pacientes.",
    summary: "Resumen corto: especialidad y años de experiencia.",
    demo: true,
  },
  {
    name: "Nombre del médico 3",
    role: "Especialidad",
    bio: "Tarjeta de ejemplo. Aquí va la presentación del tercer médico. Al pasar la carta, este texto cambia junto con la foto y el nombre.",
    summary: "Resumen corto: especialidad y años de experiencia.",
    demo: true,
  },
    ]
  : [];

export const TEAM: Doctor[] = [...REAL, ...DEMO];
