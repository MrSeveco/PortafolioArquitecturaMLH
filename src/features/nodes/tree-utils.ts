import type { DbNode, TreeNode } from "./types";

function compareSiblings(a: DbNode, b: DbNode): number {
  if (a.sort_order !== b.sort_order) {
    return a.sort_order - b.sort_order;
  }
  return a.created_at.localeCompare(b.created_at);
}

function groupByParent(nodes: DbNode[]): Map<string, DbNode[]> {
  const byParent = new Map<string, DbNode[]>();
  for (const node of nodes) {
    const key = node.parent_id ?? "__root__";
    const list = byParent.get(key);
    if (list) {
      list.push(node);
    } else {
      byParent.set(key, [node]);
    }
  }
  for (const list of byParent.values()) {
    list.sort(compareSiblings);
  }
  return byParent;
}

/** Construye el árbol ordenado desde las raíces (`parent_id === null`). */
export function buildTree(
  nodes: DbNode[],
  mediaCounts: Record<string, number>,
): TreeNode[] {
  const byParent = groupByParent(nodes);

  const build = (parentKey: string): TreeNode[] => {
    const siblings = byParent.get(parentKey) ?? [];
    return siblings.map((n) => ({
      ...n,
      mediaCount: mediaCounts[n.id] ?? 0,
      children: build(n.id),
    }));
  };

  return build("__root__");
}

export type SubtreeInfo = {
  descendantIds: Set<string>;
  descendantCount: number;
  totalMedia: number;
  /** Altura del subárbol desde el nodo: 0 si no tiene hijos, 1 si tiene hijos hoja, etc. */
  subtreeHeight: number;
};

/** Calcula descendientes, conteo total de medios y altura del subárbol de un nodo. */
export function getSubtreeInfo(
  nodeId: string,
  nodes: DbNode[],
  mediaCounts: Record<string, number>,
): SubtreeInfo {
  const byParent = groupByParent(nodes);
  const descendantIds = new Set<string>();
  let totalMedia = mediaCounts[nodeId] ?? 0;

  const visit = (id: string): number => {
    const children = byParent.get(id) ?? [];
    let maxChildHeight = -1;
    for (const child of children) {
      if (descendantIds.has(child.id)) continue;
      descendantIds.add(child.id);
      totalMedia += mediaCounts[child.id] ?? 0;
      const h = visit(child.id);
      if (h > maxChildHeight) maxChildHeight = h;
    }
    return maxChildHeight + 1;
  };

  const subtreeHeight = visit(nodeId);

  return {
    descendantIds,
    descendantCount: descendantIds.size,
    totalMedia,
    subtreeHeight,
  };
}

export type ParentCandidate = {
  node: DbNode;
  pathLabel: string;
};

/**
 * Devuelve los posibles nodos padre al mover `node`, en preorden,
 * excluyendo al propio nodo, a sus descendientes y a padres que superarían profundidad 4.
 */
export function getValidParentsForMove(
  node: DbNode,
  nodes: DbNode[],
): ParentCandidate[] {
  const byParent = groupByParent(nodes);
  const { descendantIds, subtreeHeight } = getSubtreeInfo(node.id, nodes, {});
  const out: ParentCandidate[] = [];

  const walk = (parentKey: string, trail: string[]) => {
    const siblings = byParent.get(parentKey) ?? [];
    for (const candidate of siblings) {
      if (candidate.id === node.id || descendantIds.has(candidate.id)) {
        continue;
      }
      const nextTrail = [...trail, candidate.title];
      if (candidate.depth + 1 + subtreeHeight <= 4) {
        out.push({
          node: candidate,
          pathLabel: nextTrail.join(" › "),
        });
      }
      walk(candidate.id, nextTrail);
    }
  };

  walk("__root__", []);
  return out;
}
