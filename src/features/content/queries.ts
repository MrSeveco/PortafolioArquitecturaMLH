import type { ContentNode } from "@/types/content";
import { hydrateNodeSignedUrls, loadRoots } from "./source";

export async function getRoots(): Promise<ContentNode[]> {
  return loadRoots();
}

/** Resuelve una ruta (sección + subsegmentos) y devuelve el nodo y su rastro de ancestros. */
export async function resolveNode(
  segments: string[],
  options: { sign?: boolean } = {},
): Promise<{ node: ContentNode; trail: ContentNode[] } | null> {
  let level = await getRoots();
  const trail: ContentNode[] = [];
  for (const segment of segments) {
    const next = level.find((n) => n.slug === segment);
    if (!next) return null;
    trail.push(next);
    level = next.children;
  }
  const found = trail[trail.length - 1];
  if (!found) return null;

  const node =
    options.sign === false ? found : await hydrateNodeSignedUrls(found);

  return { node, trail };
}

/** Todas las rutas publicadas existentes (para generación estática y sitemap). */
export async function listAllPaths(): Promise<string[][]> {
  const out: string[][] = [];
  const walk = (nodes: ContentNode[]) => {
    for (const n of nodes) {
      out.push(n.path);
      walk(n.children);
    }
  };
  walk(await getRoots());
  return out;
}
