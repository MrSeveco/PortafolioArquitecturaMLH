import { z } from "zod";
import { buildTree } from "@/features/nodes/tree-utils";
import type { DbNode, TreeNode } from "@/features/nodes/types";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server";
import { createSignedUrlMap } from "./storage";
import type { AdminMediaItem, DbMedia } from "./types";
import { mediaVersionToken } from "./version";

export type NodeDestination = {
  id: string;
  pathLabel: string;
  depth: number;
};

export type AdminNodeWithMedia = {
  node: DbNode;
  trail: DbNode[];
  media: AdminMediaItem[];
  destinations: NodeDestination[];
};

const uuidSchema = z.string().uuid();

export async function getAdminNodeWithMedia(
  nodeId: string,
): Promise<AdminNodeWithMedia | null> {
  if (!uuidSchema.safeParse(nodeId).success) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const [{ data: nodeRows, error: nodesError }, { data: mediaRows }] =
    await Promise.all([
      supabase
        .from("nodes")
        .select(
          "id, parent_id, slug, title, description, depth, sort_order, status, tech_sheet, cover_media_id, published_at, created_at, updated_at",
        ),
      supabase
        .from("node_media")
        .select(
          "id, node_id, kind, storage_path, cover_path, title, alt, sort_order, created_at",
        )
        .eq("node_id", nodeId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

  if (nodesError || !nodeRows) return null;

  const allNodes = nodeRows as DbNode[];
  const byId = new Map(allNodes.map((n) => [n.id, n]));
  const node = byId.get(nodeId);
  if (!node) return null;

  const trail: DbNode[] = [];
  const seen = new Set<string>();
  let cursor: DbNode | undefined = node;
  while (cursor && !seen.has(cursor.id)) {
    seen.add(cursor.id);
    trail.unshift(cursor);
    cursor = cursor.parent_id ? byId.get(cursor.parent_id) : undefined;
  }

  const tree = buildTree(allNodes, {});
  const destinations: NodeDestination[] = [];
  const walk = (items: TreeNode[], trailTitles: string[]) => {
    for (const item of items) {
      const nextTrail = [...trailTitles, item.title];
      if (item.id !== nodeId) {
        destinations.push({
          id: item.id,
          pathLabel: nextTrail.join(" › "),
          depth: item.depth,
        });
      }
      walk(item.children, nextTrail);
    }
  };
  walk(tree, []);

  const rawMedia = (mediaRows ?? []) as DbMedia[];
  const previewPaths = rawMedia.map((m) =>
    m.kind === "pdf" ? m.cover_path : m.storage_path,
  );
  const signedMap = await createSignedUrlMap(supabase, previewPaths, 600);

  const media: AdminMediaItem[] = rawMedia.map((m) => {
    const previewPath = m.kind === "pdf" ? m.cover_path : m.storage_path;
    const ver = mediaVersionToken(previewPath);
    const fallbackUrl =
      m.kind === "pdf"
        ? `/media/${m.id}/cover?v=${ver}`
        : `/media/${m.id}/file?v=${ver}`;

    return {
      ...m,
      previewUrl: (previewPath ? signedMap.get(previewPath) : undefined) ?? fallbackUrl,
    };
  });

  return { node, trail, media, destinations };
}
