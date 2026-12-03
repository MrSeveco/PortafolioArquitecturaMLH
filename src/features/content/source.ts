import { cache } from "react";
import { createSupabasePublicClient } from "@/infrastructure/supabase/public";
import type { ContentNode, MediaItem } from "@/types/content";

type PublicNodeRow = {
  id: string;
  parent_id: string | null;
  slug: string;
  title: string;
  description: string | null;
  sort_order: number;
  tech_sheet: Record<string, string> | null;
  cover_media_id: string | null;
  created_at: string;
};

type PublicMediaRow = {
  id: string;
  node_id: string;
  kind: "image" | "pdf";
  title: string | null;
  alt: string | null;
  sort_order: number;
  created_at: string;
};

const FALLBACK_ROOTS: ContentNode[] = [
  { id: "historia", slug: "historia", title: "Historia", path: ["historia"], children: [], media: [] },
  { id: "tecnologia", slug: "tecnologia", title: "Tecnología", path: ["tecnologia"], children: [], media: [] },
  {
    id: "tecnicas-de-representacion",
    slug: "tecnicas-de-representacion",
    title: "Técnicas de representación",
    path: ["tecnicas-de-representacion"],
    children: [],
    media: [],
  },
  { id: "proyectos", slug: "proyectos", title: "Proyectos", path: ["proyectos"], children: [], media: [] },
];

function sortByOrder<T extends { sort_order: number; created_at: string }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) =>
    a.sort_order !== b.sort_order
      ? a.sort_order - b.sort_order
      : a.created_at.localeCompare(b.created_at),
  );
}

/**
 * Carga el árbol de contenido publicado desde Supabase (bajo RLS anónimo).
 * Si las variables de entorno aún no existen, devuelve las 4 secciones vacías.
 */
export const loadRoots = cache(async (): Promise<ContentNode[]> => {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return FALLBACK_ROOTS;
  }

  try {
    const [{ data: nodeRows, error: nodesError }, { data: mediaRows }] =
      await Promise.all([
        supabase
          .from("nodes")
          .select(
            "id, parent_id, slug, title, description, sort_order, tech_sheet, cover_media_id, created_at",
          )
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
        supabase
          .from("node_media")
          .select("id, node_id, kind, title, alt, sort_order, created_at")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
      ]);

    if (nodesError || !nodeRows) {
      return [];
    }

    const mediaByNode = new Map<string, PublicMediaRow[]>();
    for (const m of (mediaRows ?? []) as PublicMediaRow[]) {
      const list = mediaByNode.get(m.node_id);
      if (list) list.push(m);
      else mediaByNode.set(m.node_id, [m]);
    }

    const nodesByParent = new Map<string, PublicNodeRow[]>();
    for (const n of nodeRows as PublicNodeRow[]) {
      const key = n.parent_id ?? "__root__";
      const list = nodesByParent.get(key);
      if (list) list.push(n);
      else nodesByParent.set(key, [n]);
    }

    const buildLevel = (
      parentKey: string,
      parentPath: string[],
    ): ContentNode[] => {
      const siblings = sortByOrder(nodesByParent.get(parentKey) ?? []);
      return siblings.map((row) => {
        const path = [...parentPath, row.slug];
        const rawMedia = sortByOrder(mediaByNode.get(row.id) ?? []);
        const media: MediaItem[] = rawMedia.map((m) => ({
          id: m.id,
          kind: m.kind,
          imageSrc:
            m.kind === "pdf" ? `/media/${m.id}/cover` : `/media/${m.id}/file`,
          href: m.kind === "pdf" ? `/media/${m.id}/file` : undefined,
          title: m.title ?? "",
          alt: m.alt || m.title || row.title,
        }));

        return {
          id: row.id,
          slug: row.slug,
          title: row.title,
          description: row.description ?? undefined,
          path,
          children: buildLevel(row.id, path),
          media,
          coverMediaId: row.cover_media_id,
          techSheet: row.tech_sheet ?? undefined,
        };
      });
    };

    return buildLevel("__root__", []);
  } catch {
    return [];
  }
});
