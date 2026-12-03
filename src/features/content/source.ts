import { sections } from "@/content/sections";
import type { ContentNode, MediaItem } from "@/types/content";

/**
 * Fuente de contenido estática (MVP). Cuando el panel de administración esté listo,
 * esta función se sustituirá por una lectura de Supabase con la misma forma de salida.
 */
export function loadRoots(): ContentNode[] {
  return sections.map((s) => {
    const documents: MediaItem[] = (s.documents ?? []).map((d) => ({
      id: `${s.id}/${d.pdf}`,
      kind: "pdf",
      imageSrc: `/images/${s.folder}/${d.cover}`,
      href: `/docs/${s.folder}/${encodeURIComponent(d.pdf)}`,
      title: d.title,
      alt: d.alt ?? `Portada de ${d.title}`,
    }));
    const images: MediaItem[] = s.images.map((img) => ({
      id: `${s.id}/${img.file}`,
      kind: "image",
      imageSrc: `/images/${s.folder}/${img.file}`,
      title: img.caption ?? "",
      alt: img.alt,
    }));
    return {
      id: s.id,
      slug: s.id,
      title: s.title,
      path: [s.id],
      children: [],
      media: [...documents, ...images],
      aspect: s.aspect,
    };
  });
}
