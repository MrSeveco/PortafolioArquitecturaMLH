/**
 * Contenido del MVP (imágenes locales).
 *
 * Cómo agregar una imagen:
 *  1. Copia el archivo dentro de la carpeta de la sección, p. ej. `public/images/proyectos/casa-1.jpg`.
 *  2. Agrega una entrada al arreglo `images` de esa sección con `file` (nombre del archivo) y `alt` (descripción).
 *     Opcionalmente `caption` para un pie de foto.
 *
 * Mientras `images` esté vacío, la sección muestra un estado vacío.
 * Más adelante este archivo será reemplazado por la gestión desde el panel.
 */

export type SectionImage = {
  file: string;
  alt: string;
  caption?: string;
};

export type SiteSection = {
  id: string;
  label: string;
  title: string;
  eyebrow: string;
  /** Carpeta bajo /public/images */
  folder: string;
  /** Proporción dominante de la cuadrícula */
  aspect?: "landscape" | "portrait";
  images: SectionImage[];
};

const numbered = (
  prefix: string,
  count: number,
  altPrefix: string,
): SectionImage[] =>
  Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    return {
      file: `${prefix}${n}.jpg`,
      alt: `${altPrefix} ${n}`,
    };
  });

export const sections: SiteSection[] = [
  {
    id: "historia",
    label: "Historia",
    title: "Historia",
    eyebrow: "Trayectoria",
    folder: "historia",
    aspect: "landscape",
    images: [],
  },
  {
    id: "tecnologia",
    label: "Tecnología",
    title: "Tecnología",
    eyebrow: "Herramientas",
    folder: "tecnologia",
    aspect: "portrait",
    images: numbered("tecnologia-1-", 26, "Tecnología — imagen"),
  },
  {
    id: "tecnicas-de-representacion",
    label: "Técnicas de representación",
    title: "Técnicas de representación",
    eyebrow: "Representación",
    folder: "tecnicas-de-representacion",
    aspect: "landscape",
    images: numbered("TRV01", 13, "Técnicas de representación — imagen"),
  },
  {
    id: "proyectos",
    label: "Proyectos",
    title: "Proyectos",
    eyebrow: "Portafolio",
    folder: "proyectos",
    aspect: "landscape",
    images: numbered("proyectos-1-", 10, "Proyectos — imagen"),
  },
];
