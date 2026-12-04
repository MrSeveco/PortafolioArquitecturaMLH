import { unstable_cache } from "next/cache";
import { cache } from "react";
import { createSignedUrlMap } from "@/features/media/storage";
import { mediaVersionToken } from "@/features/media/version";
import { createSupabasePublicClient } from "@/infrastructure/supabase/public";
import type { ContentNode, MediaItem } from "@/types/content";
import { PUBLIC_CONTENT_TAG } from "./revalidate";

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
  storage_path: string;
  cover_path: string | null;
  title: string | null;
  alt: string | null;
  sort_order: number;
  created_at: string;
};

type TreeWithPaths = {
  roots: ContentNode[];
  mediaPaths: Record<string, string>;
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

/** Selecciona el medio de portada de un nodo (portada explícita o primera imagen/archivo). */
export function findNodeCover(node: ContentNode): MediaItem | undefined {
  return (
    (node.coverMediaId
      ? node.media.find((m) => m.id === node.coverMediaId)
      : undefined) ??
    node.media.find((m) => m.kind === "image") ??
    node.media[0]
  );
}

const getCachedTreeWithPaths = unstable_cache(
  async (): Promise<TreeWithPaths> => {
    const mediaPaths: Record<string, string> = {};
    const supabase = createSupabasePublicClient();
    if (!supabase) {
      return { roots: FALLBACK_ROOTS, mediaPaths };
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
            .select(
              "id, node_id, kind, storage_path, cover_path, title, alt, sort_order, created_at",
            )
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: true }),
        ]);

      if (nodesError || !nodeRows) {
        return { roots: [], mediaPaths };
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
          const media: MediaItem[] = rawMedia.map((m) => {
            const objectPath = m.kind === "pdf" ? m.cover_path : m.storage_path;
            if (objectPath) {
              mediaPaths[m.id] = objectPath;
            }
            const ver = mediaVersionToken(objectPath);
            const stableUrl =
              m.kind === "pdf"
                ? `/media/${m.id}/cover?v=${ver}`
                : `/media/${m.id}/file?v=${ver}`;

            return {
              id: m.id,
              kind: m.kind,
              imageSrc: stableUrl,
              stableImageSrc: stableUrl,
              href: m.kind === "pdf" ? `/media/${m.id}/file` : undefined,
              title: m.title ?? "",
              alt: m.alt || m.title || row.title,
            };
          });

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

      return { roots: buildLevel("__root__", []), mediaPaths };
    } catch {
      return { roots: [], mediaPaths };
    }
  },
  ["public-portfolio-tree"],
  { revalidate: 300, tags: [PUBLIC_CONTENT_TAG] },
);

const loadTreeWithPaths = cache(async (): Promise<TreeWithPaths> => {
  if (!createSupabasePublicClient()) {
    return { roots: FALLBACK_ROOTS, mediaPaths: {} };
  }
  return getCachedTreeWithPaths();
});

const getCachedSignedUrls = unstable_cache(
  async (sortedPaths: string[]): Promise<Record<string, string>> => {
    const supabase = createSupabasePublicClient();
    if (!supabase || sortedPaths.length === 0) return {};
    const map = await createSignedUrlMap(supabase, sortedPaths, 3600);
    return Object.fromEntries(map.entries());
  },
  ["public-signed-urls"],
  { revalidate: 300, tags: [PUBLIC_CONTENT_TAG] },
);

export async function loadRoots(): Promise<ContentNode[]> {
  return (await loadTreeWithPaths()).roots;
}

/**
 * Firma en una sola llamada (y cachea por 5 min) las imágenes del nodo actual
 * y las portadas de sus hijos para servirlas directo desde el CDN de Supabase.
 */
export async function hydrateNodeSignedUrls(
  node: ContentNode,
): Promise<ContentNode> {
  if (!createSupabasePublicClient()) return node;

  const { mediaPaths } = await loadTreeWithPaths();
  const pathsToSign: string[] = [];

  for (const m of node.media) {
    const p = mediaPaths[m.id];
    if (p) pathsToSign.push(p);
  }
  const childCoverIds = new Set<string>();
  for (const child of node.children) {
    const cover = findNodeCover(child);
    if (cover) {
      childCoverIds.add(cover.id);
      const p = mediaPaths[cover.id];
      if (p) pathsToSign.push(p);
    }
  }

  const uniqueSorted = Array.from(new Set(pathsToSign)).sort();
  if (uniqueSorted.length === 0) return node;

  const signedRecord = await getCachedSignedUrls(uniqueSorted);
  if (Object.keys(signedRecord).length === 0) return node;

  const signItem = (m: MediaItem): MediaItem => {
    const p = mediaPaths[m.id];
    const signed = p ? signedRecord[p] : undefined;
    return signed ? { ...m, imageSrc: signed } : m;
  };

  return {
    ...node,
    media: node.media.map(signItem),
    children: node.children.map((child) => ({
      ...child,
      media: child.media.map((m) =>
        childCoverIds.has(m.id) ? signItem(m) : m,
      ),
    })),
  };
}
