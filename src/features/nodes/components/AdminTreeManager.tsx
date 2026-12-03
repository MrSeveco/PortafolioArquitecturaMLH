"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { reorderNodeAction, setNodeStatusAction } from "../actions";
import { getSubtreeInfo } from "../tree-utils";
import type { DbNode, NodeStatus, TreeNode } from "../types";
import { DeleteNodeDialog } from "./DeleteNodeDialog";
import { NodeFormModal } from "./NodeFormModal";

const statusStyle: Record<NodeStatus, string> = {
  published: "border-emerald-300 bg-emerald-50 text-emerald-800",
  draft: "border-amber-300 bg-amber-50 text-amber-800",
  archived: "border-slate-gray/40 bg-paper text-slate-blue",
};

const statusLabel: Record<NodeStatus, string> = {
  published: "Publicado",
  draft: "Borrador",
  archived: "Archivado",
};

type Props = {
  roots: TreeNode[];
  allNodes: DbNode[];
  mediaCounts: Record<string, number>;
};

type ModalState =
  | null
  | { mode: "create"; parent: DbNode }
  | { mode: "edit"; node: DbNode };

export function AdminTreeManager({ roots, allNodes, mediaCounts }: Props) {
  const router = useRouter();
  const [filterRootId, setFilterRootId] = useState<string>("all");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [modalState, setModalState] = useState<ModalState>(null);
  const [deleteTarget, setDeleteTarget] = useState<DbNode | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const visibleRoots =
    filterRootId === "all"
      ? roots
      : roots.filter((r) => r.id === filterRootId);

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReorder = (id: string, direction: "up" | "down") => {
    setActionError(null);
    startTransition(async () => {
      const res = await reorderNodeAction(id, direction);
      if (!res.ok) {
        setActionError(res.error ?? "No se pudo reordenar.");
        return;
      }
      router.refresh();
    });
  };

  const handleStatusChange = (id: string, status: NodeStatus) => {
    setActionError(null);
    startTransition(async () => {
      const res = await setNodeStatusAction(id, status);
      if (!res.ok) {
        setActionError(res.error ?? "No se pudo cambiar el estado.");
        return;
      }
      router.refresh();
    });
  };

  const renderNode = (
    node: TreeNode,
    index: number,
    siblingsCount: number,
    allAncestorsPublished: boolean,
  ) => {
    const hasChildren = node.children.length > 0;
    const isCollapsed = Boolean(collapsed[node.id]);
    const isRoot = node.parent_id === null;
    const hiddenByAncestor =
      node.status === "published" && !allAncestorsPublished;
    const techCount = Object.keys(node.tech_sheet ?? {}).length;

    return (
      <li key={node.id} className="space-y-2">
        <div className="border border-slate-gray/25 bg-white p-3.5 sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {hasChildren ? (
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    aria-label={
                      isCollapsed
                        ? `Expandir ${node.title}`
                        : `Contraer ${node.title}`
                    }
                    onClick={() => toggleCollapse(node.id)}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-slate-gray/30 text-xs text-slate-blue transition-colors hover:border-gold hover:text-deep"
                  >
                    {isCollapsed ? "▸" : "▾"}
                  </button>
                ) : (
                  <span
                    aria-hidden
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center text-xs text-slate-gray"
                  >
                    ·
                  </span>
                )}

                <span className="border border-slate-gray/30 px-1.5 py-0.5 font-display text-[10px] uppercase tracking-wider text-slate-blue">
                  N{node.depth}
                </span>

                <span className="break-words font-display text-base uppercase tracking-wide text-deep">
                  {node.title}
                </span>

                <code className="text-xs text-slate-gray">/{node.slug}</code>

                <span
                  className={`border px-2 py-0.5 text-[11px] uppercase tracking-wider ${statusStyle[node.status]}`}
                >
                  {statusLabel[node.status]}
                </span>

                {hiddenByAncestor && (
                  <span className="border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800">
                    Oculto por ancestro
                  </span>
                )}
              </div>

              {(hasChildren || node.mediaCount > 0 || techCount > 0) && (
                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 pl-8 text-xs text-slate-gray">
                  {hasChildren && (
                    <span>
                      {node.children.length}{" "}
                      {node.children.length === 1 ? "subnodo" : "subnodos"}
                    </span>
                  )}
                  {node.mediaCount > 0 && (
                    <span>
                      {node.mediaCount}{" "}
                      {node.mediaCount === 1 ? "archivo" : "archivos"}
                    </span>
                  )}
                  {techCount > 0 && <span>Ficha técnica ({techCount})</span>}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pl-8 lg:pl-0">
              <div className="flex items-center">
                <button
                  type="button"
                  disabled={index === 0 || isPending}
                  aria-label={`Subir ${node.title}`}
                  onClick={() => handleReorder(node.id, "up")}
                  className="border border-slate-gray/30 px-2.5 py-1.5 text-xs text-slate-blue transition-colors hover:border-gold hover:text-deep disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={index === siblingsCount - 1 || isPending}
                  aria-label={`Bajar ${node.title}`}
                  onClick={() => handleReorder(node.id, "down")}
                  className="-ml-px border border-slate-gray/30 px-2.5 py-1.5 text-xs text-slate-blue transition-colors hover:border-gold hover:text-deep disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ↓
                </button>
              </div>

              <select
                aria-label={`Estado de ${node.title}`}
                disabled={isPending}
                value={node.status}
                onChange={(e) =>
                  handleStatusChange(node.id, e.target.value as NodeStatus)
                }
                className="border border-slate-gray/30 bg-paper px-2.5 py-1.5 text-xs text-deep focus:border-gold focus:outline-none disabled:opacity-50"
              >
                <option value="draft">Borrador</option>
                <option value="published">Publicado</option>
                <option value="archived">Archivado</option>
              </select>

              {node.depth < 4 && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setModalState({ mode: "create", parent: node })}
                  className="border border-gold/70 px-3 py-1.5 font-display text-[11px] uppercase tracking-wider text-deep transition-colors hover:bg-gold hover:text-carbon disabled:opacity-50"
                >
                  + Subnodo
                </button>
              )}

              <Link
                href={`/admin/nodes/${node.id}`}
                className="border border-slate-gray/35 px-3 py-1.5 font-display text-[11px] uppercase tracking-wider text-deep transition-colors hover:border-gold hover:text-gold"
              >
                Archivos{node.mediaCount > 0 ? ` (${node.mediaCount})` : ""}
              </Link>

              <button
                type="button"
                disabled={isPending}
                onClick={() => setModalState({ mode: "edit", node })}
                className="border border-slate-gray/35 px-3 py-1.5 font-display text-[11px] uppercase tracking-wider text-slate-blue transition-colors hover:border-deep hover:text-deep disabled:opacity-50"
              >
                Editar
              </button>

              {!isRoot && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setDeleteTarget(node)}
                  className="border border-red-200 px-3 py-1.5 font-display text-[11px] uppercase tracking-wider text-red-700 transition-colors hover:border-red-400 hover:bg-red-50 disabled:opacity-50"
                >
                  Eliminar
                </button>
              )}
            </div>
          </div>
        </div>

        {hasChildren && !isCollapsed && (
          <ul className="ml-3 space-y-2 border-l border-slate-gray/25 pl-3 sm:ml-6 sm:pl-5">
            {node.children.map((child, childIdx) =>
              renderNode(
                child,
                childIdx,
                node.children.length,
                allAncestorsPublished && node.status === "published",
              ),
            )}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterRootId("all")}
          className={`shrink-0 border px-4 py-2 font-display text-xs uppercase tracking-widest transition-colors ${
            filterRootId === "all"
              ? "border-deep bg-deep text-white"
              : "border-slate-gray/30 bg-white text-slate-blue hover:border-gold hover:text-deep"
          }`}
        >
          Todas ({roots.length})
        </button>
        {roots.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setFilterRootId(r.id)}
            className={`shrink-0 border px-4 py-2 font-display text-xs uppercase tracking-widest transition-colors ${
              filterRootId === r.id
                ? "border-deep bg-deep text-white"
                : "border-slate-gray/30 bg-white text-slate-blue hover:border-gold hover:text-deep"
            }`}
          >
            {r.title}
          </button>
        ))}
      </div>

      {actionError && (
        <p
          role="alert"
          className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {actionError}
        </p>
      )}

      <ul className="space-y-4">
        {visibleRoots.map((root, idx) =>
          renderNode(root, idx, visibleRoots.length, true),
        )}
      </ul>

      {modalState?.mode === "create" && (
        <NodeFormModal
          mode="create"
          parent={modalState.parent}
          onClose={() => setModalState(null)}
          onSaved={() => router.refresh()}
        />
      )}

      {modalState?.mode === "edit" && (
        <NodeFormModal
          mode="edit"
          node={modalState.node}
          allNodes={allNodes}
          onClose={() => setModalState(null)}
          onSaved={() => router.refresh()}
        />
      )}

      {deleteTarget && (
        <DeleteNodeDialog
          node={deleteTarget}
          info={getSubtreeInfo(deleteTarget.id, allNodes, mediaCounts)}
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => router.refresh()}
        />
      )}
    </div>
  );
}
