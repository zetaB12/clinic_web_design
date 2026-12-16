export type Doctor = {
  name: string;
  role: string;
  /** Texto del lado izquierdo al seleccionar al médico. */
  bio: string;
  /** Texto corto de la ficha, bajo la foto. */
  summary: string;
  /** Ruta dentro de public/, p. ej. "image/equipo/jhordan.webp" (vertical, 4:5). */
  photo?: string;
};

export const TEAM: Doctor[] = [
  {
    name: 'Dr. Jhordan Bolaños',
    role: 'Equipo médico',
    bio: 'En Rejuvena, cada tratamiento empieza con una valoración: escuchamos lo que buscas, evaluamos tu caso y te proponemos un plan a tu medida, con resultados naturales.',
    summary: 'Medicina estética en Rejuvena, Trujillo.',
    photo: 'image/equipo/jhordan.webp'
  },
  {
    name: 'Dr. José Pérez',
    role: 'Equipo médico',
    bio: 'Te acompaña desde la valoración hasta el control después del tratamiento, explicándote cada paso para que decidas con calma y con la información completa.',
    summary: 'Medicina estética en Rejuvena, Trujillo.',
    photo: 'image/equipo/jose-perez.webp'
  },
  {
    name: 'Dra. Karla Abanto',
    role: 'Equipo médico',
    bio: 'Escucha lo que quieres mejorar y te propone un plan acorde a tu piel y a tus rasgos, buscando un resultado natural que siga siendo tuyo.',
    summary: 'Medicina estética en Rejuvena, Trujillo.',
    photo: 'image/equipo/karla-abanto.webp'
  }
];
