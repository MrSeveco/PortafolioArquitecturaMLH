"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server";
import { revalidatePublicSite } from "@/features/content/revalidate";
import { removeMediaObjects } from "@/features/media/storage";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server";
import {
  createNodeSchema,
  deleteNodeSchema,
  parseTechSheet,
  reorderNodeSchema,
  statusActionSchema,
  updateNodeSchema,
} from "./schemas";
import type { NodeStatus } from "./types";

export type ActionResult = {
  ok: boolean;
  error: string | null;
};

function formatDbError(err: { code?: string; message?: string }): string {
  if (err.code === "23505") {
    return "Ya existe otro elemento en el mismo nivel con ese slug.";
  }
  const msg = err.message ?? "";
  if (
    msg.includes("ciclo") ||
    msg.includes("Profundidad") ||
    msg.includes("raíz") ||
    msg.includes("padre")
  ) {
    return msg;
  }
  return "No se pudo guardar el cambio. Intenta de nuevo.";
}

async function getNextSortOrder(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  parentId: string,
): Promise<number> {
  const { data } = await supabase
    .from("nodes")
    .select("sort_order")
    .eq("parent_id", parentId)
    .order("sort_order", { ascending: false })
    .limit(1);

  const first = (data ?? [])[0] as { sort_order: number } | undefined;
  return first ? first.sort_order + 1 : 0;
}

export async function createNodeAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const parsed = createNodeSchema.safeParse({
    parentId: formData.get("parentId"),
    title: formData.get("title"),
    slug: formData.get("slug"),
    description: formData.get("description") ?? undefined,
    status: formData.get("status"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
    };
  }

  const techSheet = parseTechSheet(formData.get("techSheet"));
  const sortOrder = await getNextSortOrder(supabase, parsed.data.parentId);

  const { error } = await supabase.from("nodes").insert({
    parent_id: parsed.data.parentId,
    title: parsed.data.title,
    slug: parsed.data.slug,
    description: parsed.data.description || null,
    status: parsed.data.status,
    sort_order: sortOrder,
    tech_sheet: techSheet,
  });

  if (error) {
    return { ok: false, error: formatDbError(error) };
  }

  revalidatePath("/admin");
  revalidatePublicSite();
  return { ok: true, error: null };
}

export async function updateNodeAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const rawSlug = formData.get("slug");
  const rawParentId = formData.get("parentId");

  const parsed = updateNodeSchema.safeParse({
    id: formData.get("id"),
    title: formData.get("title"),
    slug: typeof rawSlug === "string" && rawSlug.length > 0 ? rawSlug : undefined,
    parentId:
      typeof rawParentId === "string" && rawParentId.length > 0
        ? rawParentId
        : undefined,
    description: formData.get("description") ?? undefined,
    status: formData.get("status"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
    };
  }

  const { data: current, error: fetchError } = await supabase
    .from("nodes")
    .select("id, parent_id, slug")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (fetchError || !current) {
    return { ok: false, error: "El elemento no existe." };
  }

  const techSheet = parseTechSheet(formData.get("techSheet"));
  const isRoot = current.parent_id === null;

  if (isRoot) {
    const { error } = await supabase
      .from("nodes")
      .update({
        title: parsed.data.title,
        description: parsed.data.description || null,
        status: parsed.data.status,
        tech_sheet: techSheet,
      })
      .eq("id", parsed.data.id);

    if (error) {
      return { ok: false, error: formatDbError(error) };
    }
  } else {
    if (!parsed.data.slug) {
      return { ok: false, error: "El slug es obligatorio." };
    }

    const payload: {
      title: string;
      slug: string;
      description: string | null;
      status: NodeStatus;
      tech_sheet: Record<string, string> | null;
      parent_id?: string;
      sort_order?: number;
    } = {
      title: parsed.data.title,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      status: parsed.data.status,
      tech_sheet: techSheet,
    };

    if (parsed.data.parentId && parsed.data.parentId !== current.parent_id) {
      payload.parent_id = parsed.data.parentId;
      payload.sort_order = await getNextSortOrder(supabase, parsed.data.parentId);
    }

    const { error } = await supabase
      .from("nodes")
      .update(payload)
      .eq("id", parsed.data.id);

    if (error) {
      return { ok: false, error: formatDbError(error) };
    }
  }

  revalidatePath("/admin");
  revalidatePublicSite();
  return { ok: true, error: null };
}

export async function reorderNodeAction(
  id: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const parsed = reorderNodeSchema.safeParse({ id, direction });
  if (!parsed.success) {
    return { ok: false, error: "Parámetros inválidos." };
  }

  const { data: current } = await supabase
    .from("nodes")
    .select("id, parent_id")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!current) {
    return { ok: false, error: "El elemento no existe." };
  }

  const baseQuery = supabase
    .from("nodes")
    .select("id, sort_order")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const { data: siblings, error: listError } = current.parent_id
    ? await baseQuery.eq("parent_id", current.parent_id)
    : await baseQuery.is("parent_id", null);

  if (listError || !siblings) {
    return { ok: false, error: "No se pudo consultar el orden actual." };
  }

  const rows = siblings as { id: string; sort_order: number }[];
  const idx = rows.findIndex((r) => r.id === parsed.data.id);
  if (idx === -1) {
    return { ok: false, error: "Elemento no encontrado." };
  }

  const targetIdx = parsed.data.direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= rows.length) {
    return { ok: true, error: null };
  }

  const reordered = [...rows];
  const moved = reordered[idx]!;
  const swapped = reordered[targetIdx]!;
  reordered[idx] = swapped;
  reordered[targetIdx] = moved;

  const updates = reordered
    .map((row, newOrder) => ({ id: row.id, oldOrder: row.sort_order, newOrder }))
    .filter((item) => item.oldOrder !== item.newOrder);

  for (const item of updates) {
    const { error } = await supabase
      .from("nodes")
      .update({ sort_order: item.newOrder })
      .eq("id", item.id);

    if (error) {
      return { ok: false, error: formatDbError(error) };
    }
  }

  revalidatePath("/admin");
  revalidatePublicSite();
  return { ok: true, error: null };
}

export async function setNodeStatusAction(
  id: string,
  status: NodeStatus,
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const parsed = statusActionSchema.safeParse({ id, status });
  if (!parsed.success) {
    return { ok: false, error: "Estado inválido." };
  }

  const { error } = await supabase
    .from("nodes")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id);

  if (error) {
    return { ok: false, error: formatDbError(error) };
  }

  revalidatePath("/admin");
  revalidatePublicSite();
  return { ok: true, error: null };
}

export async function deleteNodeAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const parsed = deleteNodeSchema.safeParse({ id });
  if (!parsed.success) {
    return { ok: false, error: "Identificador inválido." };
  }

  const { data: current } = await supabase
    .from("nodes")
    .select("id, parent_id")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!current) {
    return { ok: false, error: "El elemento no existe." };
  }

  if (current.parent_id === null) {
    return { ok: false, error: "Las secciones raíz no se pueden eliminar." };
  }

  // Recolectar los archivos de todo el subárbol antes del CASCADE en BD.
  const { data: allNodeRows } = await supabase
    .from("nodes")
    .select("id, parent_id");

  const childrenMap = new Map<string, string[]>();
  for (const row of (allNodeRows ?? []) as { id: string; parent_id: string | null }[]) {
    if (!row.parent_id) continue;
    const list = childrenMap.get(row.parent_id);
    if (list) list.push(row.id);
    else childrenMap.set(row.parent_id, [row.id]);
  }

  const targetIds: string[] = [];
  const queue = [parsed.data.id];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const nextId = queue.shift()!;
    if (visited.has(nextId)) continue;
    visited.add(nextId);
    targetIds.push(nextId);
    for (const childId of childrenMap.get(nextId) ?? []) {
      queue.push(childId);
    }
  }

  const { data: mediaRows } = await supabase
    .from("node_media")
    .select("storage_path, cover_path")
    .in("node_id", targetIds);

  const pathsToRemove = ((mediaRows ?? []) as {
    storage_path: string;
    cover_path: string | null;
  }[]).flatMap((m) => [m.storage_path, m.cover_path]);

  const { error } = await supabase
    .from("nodes")
    .delete()
    .eq("id", parsed.data.id);

  if (error) {
    return { ok: false, error: formatDbError(error) };
  }

  await removeMediaObjects(supabase, pathsToRemove);

  revalidatePath("/admin");
  revalidatePublicSite();
  return { ok: true, error: null };
}
