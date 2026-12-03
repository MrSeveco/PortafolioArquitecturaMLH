import type { ContentNode } from "@/types/content";
import { loadRoots } from "./source";

export function getRoots(): ContentNode[] {
  return loadRoots();
}

/** Resuelve una ruta (sección + subsegmentos) y devuelve el nodo y su rastro de ancestros. */
export function resolveNode(
  segments: string[],
): { node: ContentNode; trail: ContentNode[] } | null {
  let level = getRoots();
  const trail: ContentNode[] = [];
  for (const segment of segments) {
    const next = level.find((n) => n.slug === segment);
    if (!next) return null;
    trail.push(next);
    level = next.children;
  }
  const node = trail[trail.length - 1];
  return node ? { node, trail } : null;
}

/** Todas las rutas existentes (para generación estática). */
export function listAllPaths(): string[][] {
  const out: string[][] = [];
  const walk = (nodes: ContentNode[]) => {
    for (const n of nodes) {
      out.push(n.path);
      walk(n.children);
    }
  };
  walk(getRoots());
  return out;
}
