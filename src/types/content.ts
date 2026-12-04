export type MediaKind = "image" | "pdf";

export type MediaItem = {
  id: string;
  kind: MediaKind;
  /** Imagen a mostrar (URL firmada directa o ruta local). */
  imageSrc: string;
  /** Ruta estable para Open Graph y metadatos cuando `imageSrc` es firmada. */
  stableImageSrc?: string;
  /** Solo PDFs: enlace al documento completo. */
  href?: string;
  title: string;
  alt: string;
};

export type ContentNode = {
  id: string;
  slug: string;
  title: string;
  description?: string;
  /** Segmentos de URL desde la raíz, p. ej. ["historia", "historia-1"]. */
  path: string[];
  children: ContentNode[];
  media: MediaItem[];
  coverMediaId?: string | null;
  /** Ficha técnica opcional (clave → valor). */
  techSheet?: Record<string, string>;
  /** Proporción de la cuadrícula de imágenes. */
  aspect?: "landscape" | "portrait";
};
