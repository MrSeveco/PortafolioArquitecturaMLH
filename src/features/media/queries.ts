import { z } from "zod";
import type { DbNode } from "@/features/nodes/types";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server";
import type { DbMedia } from "./types";

export type AdminNodeWithMedia = {
  node: DbNode;
  trail: DbNode[];
  media: DbMedia[];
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

  return {
    node,
    trail,
    media: (mediaRows ?? []) as DbMedia[],
  };
}
