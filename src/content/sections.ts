/**
 * Contenido del MVP (imágenes "quemadas" en código).
 *
 * Cómo agregar una imagen:
 *  1. Copia el archivo dentro de la carpeta de la sección, p. ej. `public/images/proyectos/casa-1.jpg`.
 *  2. Agrega una entrada al arreglo `images` de esa sección con `file` (nombre del archivo) y `alt` (descripción).
 *     Opcionalmente `caption` para un pie de foto, y `width`/`height` reales para evitar saltos de diseño.
 *
 * Ejemplo:
 *   { file: "casa-1.jpg", alt: "Fachada de la casa", caption: "Casa X, Manizales" }
 *
 * Mientras `images` esté vacío, la sección muestra un estado vacío.
 * Más adelante este archivo será reemplazado por la gestión desde el panel.
 */

export type SectionImage = {
  file: string;
  alt: string;
  caption?: string;
  width?: number;
  height?: number;
};

export type SiteSection = {
  id: string;
  label: string;
  title: string;
  eyebrow: string;
  /** Carpeta bajo /public/images */
  folder: string;
  images: SectionImage[];
};

export const sections: SiteSection[] = [
  { id: "historia", label: "Historia", title: "Historia", eyebrow: "Trayectoria", folder: "historia", images: [] },
  { id: "tecnologia", label: "Tecnología", title: "Tecnología", eyebrow: "Herramientas", folder: "tecnologia", images: [] },
  {
    id: "tecnicas-de-representacion",
    label: "Técnicas de representación",
    title: "Técnicas de representación",
    eyebrow: "Representación",
    folder: "tecnicas-de-representacion",
    images: [],
  },
  { id: "proyectos", label: "Proyectos", title: "Proyectos", eyebrow: "Portafolio", folder: "proyectos", images: [] },
];
