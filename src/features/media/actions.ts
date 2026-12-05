"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server";
import { revalidatePublicSite } from "@/features/content/revalidate";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server";
import {
  deleteMediaSchema,
  isSafeNodePath,
  moveMediaSchema,
  registerMediaSchema,
  reorderMediaSchema,
  replaceMediaFileSchema,
  setNodeCoverSchema,
  updateMediaMetaSchema,
} from "./schemas";
import { removeMediaObjects } from "./storage";

export type MediaActionResult = {
  ok: boolean;
  error: string | null;
};

export type RegisterMediaInput = {
  nodeId: string;
  kind: "image" | "pdf";
  storagePath: string;
  coverPath?: string | null;
  title?: string;
  alt?: string;
};

export async function registerMediaAction(
  input: RegisterMediaInput,
): Promise<MediaActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const parsed = registerMediaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos de archivo inválidos.",
    };
  }

  const { nodeId, kind, storagePath, coverPath, title, alt } = parsed.data;

  const { data: lastRows } = await supabase
    .from("node_media")
    .select("sort_order")
    .eq("node_id", nodeId)
    .order("sort_order", { ascending: false })
    .limit(1);

  const last = (lastRows ?? [])[0] as { sort_order: number } | undefined;
  const nextSortOrder = last ? last.sort_order + 1 : 0;

  const { error } = await supabase.from("node_media").insert({
    node_id: nodeId,
    kind,
    storage_path: storagePath,
    cover_path: coverPath ?? null,
    title: title || null,
    alt: alt || null,
    sort_order: nextSortOrder,
  });

  if (error) {
    // Compensación anti-huérfanos: si falla el registro en BD, borra lo recién subido.
    await removeMediaObjects(supabase, [storagePath, coverPath]);
    return {
      ok: false,
      error: "No se pudo registrar el archivo en la base de datos.",
    };
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/nodes/${nodeId}`);
  revalidatePublicSite();
  return { ok: true, error: null };
}

export async function updateMediaMetaAction(input: {
  id: string;
  title?: string;
  alt?: string;
}): Promise<MediaActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const parsed = updateMediaMetaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
    };
  }

  const { data, error } = await supabase
    .from("node_media")
    .update({
      title: parsed.data.title || null,
      alt: parsed.data.alt || null,
    })
    .eq("id", parsed.data.id)
    .select("node_id")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "No se pudo actualizar los datos del archivo." };
  }

  revalidatePath(`/admin/nodes/${data.node_id}`);
  revalidatePublicSite();
  return { ok: true, error: null };
}

export async function reorderMediaAction(
  id: string,
  direction: "up" | "down",
): Promise<MediaActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const parsed = reorderMediaSchema.safeParse({ id, direction });
  if (!parsed.success) {
    return { ok: false, error: "Parámetros inválidos." };
  }

  const { data: current } = await supabase
    .from("node_media")
    .select("id, node_id")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!current) {
    return { ok: false, error: "El archivo no existe." };
  }

  const { data: siblings, error: listError } = await supabase
    .from("node_media")
    .select("id, sort_order")
    .eq("node_id", current.node_id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (listError || !siblings) {
    return { ok: false, error: "No se pudo consultar el orden actual." };
  }

  const rows = siblings as { id: string; sort_order: number }[];
  const idx = rows.findIndex((r) => r.id === parsed.data.id);
  if (idx === -1) {
    return { ok: false, error: "Archivo no encontrado." };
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
      .from("node_media")
      .update({ sort_order: item.newOrder })
      .eq("id", item.id);

    if (error) {
      return { ok: false, error: "No se pudo actualizar el orden." };
    }
  }

  revalidatePath(`/admin/nodes/${current.node_id}`);
  revalidatePublicSite();
  return { ok: true, error: null };
}

export async function setNodeCoverAction(
  nodeId: string,
  mediaId: string | null,
): Promise<MediaActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const parsed = setNodeCoverSchema.safeParse({ nodeId, mediaId });
  if (!parsed.success) {
    return { ok: false, error: "Parámetros inválidos." };
  }

  const { error } = await supabase
    .from("nodes")
    .update({ cover_media_id: parsed.data.mediaId })
    .eq("id", parsed.data.nodeId);

  if (error) {
    return { ok: false, error: "No se pudo actualizar la portada." };
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/nodes/${parsed.data.nodeId}`);
  revalidatePublicSite();
  return { ok: true, error: null };
}

export async function deleteMediaAction(id: string): Promise<MediaActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const parsed = deleteMediaSchema.safeParse({ id });
  if (!parsed.success) {
    return { ok: false, error: "Identificador inválido." };
  }

  const { data: row } = await supabase
    .from("node_media")
    .select("id, node_id, storage_path, cover_path")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!row) {
    return { ok: false, error: "El archivo no existe." };
  }

  const { error } = await supabase
    .from("node_media")
    .delete()
    .eq("id", parsed.data.id);

  if (error) {
    return { ok: false, error: "No se pudo eliminar el archivo." };
  }

  await removeMediaObjects(supabase, [row.storage_path, row.cover_path]);

  revalidatePath("/admin");
  revalidatePath(`/admin/nodes/${row.node_id}`);
  revalidatePublicSite();
  return { ok: true, error: null };
}

export async function replaceMediaFileAction(input: {
  id: string;
  target: "file" | "cover";
  newPath: string;
}): Promise<MediaActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const parsed = replaceMediaFileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Parámetros de reemplazo inválidos." };
  }

  const { id, target, newPath } = parsed.data;

  const { data: row } = await supabase
    .from("node_media")
    .select("id, node_id, kind, storage_path, cover_path")
    .eq("id", id)
    .maybeSingle();

  if (!row) {
    if (newPath.startsWith("nodes/")) {
      await removeMediaObjects(supabase, [newPath]);
    }
    return { ok: false, error: "El archivo no existe." };
  }

  const validTarget =
    target === "file"
      ? row.kind === "image" && isSafeNodePath(row.node_id, newPath, "image")
      : row.kind === "pdf" &&
        isSafeNodePath(row.node_id, newPath, "image", "covers");

  if (!validTarget) {
    return { ok: false, error: "La nueva ruta no corresponde al tipo de archivo." };
  }

  const oldPath = target === "file" ? row.storage_path : row.cover_path;
  const updatePayload =
    target === "file" ? { storage_path: newPath } : { cover_path: newPath };

  const { error } = await supabase
    .from("node_media")
    .update(updatePayload)
    .eq("id", id);

  if (error) {
    await removeMediaObjects(supabase, [newPath]);
    return { ok: false, error: "No se pudo guardar la imagen editada." };
  }

  if (oldPath && oldPath !== newPath) {
    await removeMediaObjects(supabase, [oldPath]);
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/nodes/${row.node_id}`);
  revalidatePublicSite();
  return { ok: true, error: null };
}

export async function moveMediaAction(input: {
  mediaIds: string[];
  targetNodeId: string;
}): Promise<MediaActionResult & { movedCount?: number; targetTitle?: string }> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase no está configurado." };
  }

  const parsed = moveMediaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Parámetros inválidos.",
    };
  }

  const uniqueIds = Array.from(new Set(parsed.data.mediaIds));
  const { targetNodeId } = parsed.data;

  const { data: targetNode } = await supabase
    .from("nodes")
    .select("id, title")
    .eq("id", targetNodeId)
    .maybeSingle();

  if (!targetNode) {
    return { ok: false, error: "El nodo destino no existe." };
  }

  const { data: selectedRows, error: fetchError } = await supabase
    .from("node_media")
    .select("id, node_id, sort_order")
    .in("id", uniqueIds)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (fetchError || !selectedRows) {
    return { ok: false, error: "No se pudieron consultar los archivos." };
  }

  const movingRows = (
    selectedRows as { id: string; node_id: string; sort_order: number }[]
  ).filter((r) => r.node_id !== targetNodeId);

  if (movingRows.length === 0) {
    return {
      ok: false,
      error: "Los archivos seleccionados ya están en ese nodo.",
    };
  }

  const movingIds = movingRows.map((r) => r.id);
  const sourceNodeIds = Array.from(new Set(movingRows.map((r) => r.node_id)));

  // Liberar cover_media_id en nodos origen antes de cambiar node_id (FK compuesta nodes_cover_fk).
  const { error: clearCoverError } = await supabase
    .from("nodes")
    .update({ cover_media_id: null })
    .in("id", sourceNodeIds)
    .in("cover_media_id", movingIds);

  if (clearCoverError) {
    return { ok: false, error: "No se pudo liberar la portada de origen." };
  }

  const { data: lastRows } = await supabase
    .from("node_media")
    .select("sort_order")
    .eq("node_id", targetNodeId)
    .order("sort_order", { ascending: false })
    .limit(1);

  const last = (lastRows ?? [])[0] as { sort_order: number } | undefined;
  const startOrder = last ? last.sort_order + 1 : 0;

  let movedCount = 0;
  for (let i = 0; i < movingRows.length; i++) {
    const row = movingRows[i]!;
    const { error: moveError } = await supabase
      .from("node_media")
      .update({ node_id: targetNodeId, sort_order: startOrder + i })
      .eq("id", row.id);

    if (moveError) {
      revalidatePath("/admin");
      revalidatePath(`/admin/nodes/${targetNodeId}`);
      for (const srcId of sourceNodeIds) {
        revalidatePath(`/admin/nodes/${srcId}`);
      }
      revalidatePublicSite();
      return {
        ok: false,
        error: "No se pudieron transferir todos los archivos.",
      };
    }
    movedCount++;
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/nodes/${targetNodeId}`);
  for (const srcId of sourceNodeIds) {
    revalidatePath(`/admin/nodes/${srcId}`);
  }
  revalidatePublicSite();

  return {
    ok: true,
    error: null,
    movedCount,
    targetTitle: targetNode.title,
  };
}
