"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { deleteNodeAction } from "../actions";
import type { SubtreeInfo } from "../tree-utils";
import type { DbNode } from "../types";

type Props = {
  node: DbNode;
  info: SubtreeInfo;
  onClose: () => void;
  onDeleted: () => void;
};

export function DeleteNodeDialog({ node, info, onClose, onDeleted }: Props) {
  const titleId = useId();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isPending, onClose]);

  const handleConfirm = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteNodeAction(node.id);
      if (!res.ok) {
        setError(res.error ?? "No se pudo eliminar.");
        return;
      }
      onDeleted();
      onClose();
    });
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={() => {
        if (!isPending) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-carbon/70 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md border border-slate-gray/30 bg-white p-6"
      >
        <p className="font-display text-xs uppercase tracking-[0.25em] text-red-700">
          Confirmar eliminación
        </p>
        <h2
          id={titleId}
          className="mt-2 font-display text-xl uppercase tracking-wide text-deep"
        >
          Eliminar «{node.title}»
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-slate-blue">
          Esta acción no se puede deshacer y eliminará en cascada{" "}
          <strong className="text-deep">
            {info.descendantCount}{" "}
            {info.descendantCount === 1 ? "subnodo" : "subnodos"}
          </strong>{" "}
          y{" "}
          <strong className="text-deep">
            {info.totalMedia}{" "}
            {info.totalMedia === 1 ? "archivo asociado" : "archivos asociados"}
          </strong>
          .
        </p>

        {error && (
          <p
            role="alert"
            className="mt-4 border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="border border-slate-gray/40 px-4 py-2 font-display text-xs uppercase tracking-widest text-slate-blue transition-colors hover:border-deep hover:text-deep disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={handleConfirm}
            className="bg-red-700 px-5 py-2 font-display text-xs uppercase tracking-widest text-white transition-colors hover:bg-red-800 disabled:opacity-60"
          >
            {isPending ? "Eliminando..." : "Eliminar definitivamente"}
          </button>
        </div>
      </div>
    </div>
  );
}
