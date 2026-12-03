import { createSupabaseServerClient } from "@/infrastructure/supabase/server";
import { buildTree } from "./tree-utils";
import type { DbNode, TreeNode } from "./types";

export type AdminNodesResult =
  | { ok: false; error: string }
  | {
      ok: true;
      nodes: DbNode[];
      roots: TreeNode[];
      mediaCounts: Record<string, number>;
    };

export async function getAdminNodesData(): Promise<AdminNodesResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const [{ data: nodeRows, error: nodesError }, { data: mediaRows }] =
    await Promise.all([
      supabase
        .from("nodes")
        .select(
          "id, parent_id, slug, title, description, depth, sort_order, status, tech_sheet, cover_media_id, published_at, created_at, updated_at",
        )
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase.from("node_media").select("node_id"),
    ]);

  if (nodesError) {
    return { ok: false, error: nodesError.message };
  }

  const mediaCounts: Record<string, number> = {};
  for (const row of (mediaRows ?? []) as { node_id: string }[]) {
    mediaCounts[row.node_id] = (mediaCounts[row.node_id] ?? 0) + 1;
  }

  const nodes = (nodeRows ?? []) as DbNode[];
  const roots = buildTree(nodes, mediaCounts);

  return { ok: true, nodes, roots, mediaCounts };
}
