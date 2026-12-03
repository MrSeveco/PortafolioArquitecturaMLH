/**
 * Contenido del MVP (imágenes y documentos PDF locales).
 *
 * Cómo agregar una imagen:
 *  1. Copia el archivo dentro de `public/images/<folder>/`.
 *  2. Agrega `{ file: "nombre.jpg", alt: "Descripción" }` en `images`.
 *
 * Cómo agregar un PDF con portada:
 *  1. Copia el PDF en `public/docs/<folder>/documento.pdf`.
 *  2. Copia su imagen de portada en `public/images/<folder>/documento.jpg`.
 *  3. Agrega `{ pdf: "documento.pdf", cover: "documento.jpg", title: "Título" }` en `documents`.
 *
 * Mientras `images` y `documents` estén vacíos, la sección muestra un estado vacío.
 * Más adelante este archivo será reemplazado por la gestión desde el panel.
 */

export type SectionImage = {
  file: string;
  alt: string;
  caption?: string;
};

export type SectionDocument = {
  /** Archivo PDF dentro de public/docs/<folder>/ */
  pdf: string;
  /** Imagen de portada dentro de public/images/<folder>/ */
  cover: string;
  title: string;
  alt?: string;
};

export type SiteSection = {
  id: string;
  label: string;
  title: string;
  eyebrow: string;
  /** Carpeta bajo /public/images y /public/docs */
  folder: string;
  /** Proporción dominante de la cuadrícula */
  aspect?: "landscape" | "portrait";
  images: SectionImage[];
  documents?: SectionDocument[];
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
    documents: [
      {
        pdf: "Estación Saint Pancras.pdf",
        cover: "historia-1.jpg",
        title: "Estación Saint Pancras",
        alt: "Portada de Estación Saint Pancras — Historia y Teoría II",
      },
      {
        pdf: "Ploter.pdf",
        cover: "historia-2.jpg",
        title: "Estación Saint Pancras — Ploter",
        alt: "Portada de Estación Saint Pancras — Ploter (Londres, 1868)",
      },
    ],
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
