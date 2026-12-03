"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { createNodeAction, updateNodeAction } from "../actions";
import { slugify } from "../slug";
import { getValidParentsForMove } from "../tree-utils";
import type { DbNode, NodeStatus } from "../types";

type TechRow = {
  rowId: number;
  key: string;
  value: string;
};

const QUICK_FIELDS = ["Ubicación", "Área", "Año", "Cliente", "Materiales"];

type Props =
  | {
      mode: "create";
      parent: DbNode;
      onClose: () => void;
      onSaved: () => void;
    }
  | {
      mode: "edit";
      node: DbNode;
      allNodes: DbNode[];
      onClose: () => void;
      onSaved: () => void;
    };

export function NodeFormModal(props: Props) {
  const headingId = useId();
  const isEdit = props.mode === "edit";
  const editNode = isEdit ? props.node : null;
  const isRoot = editNode ? editNode.parent_id === null : false;

  const [title, setTitle] = useState(editNode?.title ?? "");
  const [slug, setSlug] = useState(editNode?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [parentId, setParentId] = useState(editNode?.parent_id ?? "");
  const [description, setDescription] = useState(editNode?.description ?? "");
  const [status, setStatus] = useState<NodeStatus>(editNode?.status ?? "draft");
  const [techRows, setTechRows] = useState<TechRow[]>(() =>
    Object.entries(editNode?.tech_sheet ?? {}).map(([key, value], idx) => ({
      rowId: idx + 1,
      key,
      value,
    })),
  );
  const [nextRowId, setNextRowId] = useState(() =>
    Object.keys(editNode?.tech_sheet ?? {}).length + 1,
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) {
        props.onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isPending, props]);

  const parentCandidates =
    isEdit && editNode && !isRoot
      ? getValidParentsForMove(editNode, props.allNodes)
      : [];

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEdit && !slugTouched) {
      setSlug(slugify(val));
    }
  };

  const addTechRow = (presetKey = "") => {
    if (
      presetKey &&
      techRows.some(
        (r) => r.key.trim().toLowerCase() === presetKey.toLowerCase(),
      )
    ) {
      return;
    }
    setTechRows((prev) => [
      ...prev,
      { rowId: nextRowId, key: presetKey, value: "" },
    ]);
    setNextRowId((n) => n + 1);
  };

  const updateTechRow = (
    rowId: number,
    field: "key" | "value",
    val: string,
  ) => {
    setTechRows((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, [field]: val } : row)),
    );
  };

  const removeTechRow = (rowId: number) => {
    setTechRows((prev) => prev.filter((row) => row.rowId !== rowId));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    if (isEdit && editNode) {
      formData.set("id", editNode.id);
      if (!isRoot) {
        formData.set("slug", slug.trim());
        if (parentId) formData.set("parentId", parentId);
      }
    } else if (props.mode === "create") {
      formData.set("parentId", props.parent.id);
      formData.set("slug", slug.trim());
    }

    formData.set("title", title);
    formData.set("description", description);
    formData.set("status", status);
    formData.set(
      "techSheet",
      JSON.stringify(techRows.map(({ key, value }) => ({ key, value }))),
    );

    startTransition(async () => {
      const res = isEdit
        ? await updateNodeAction({ ok: false, error: null }, formData)
        : await createNodeAction({ ok: false, error: null }, formData);

      if (!res.ok) {
        setError(res.error ?? "No se pudo guardar.");
        return;
      }
      props.onSaved();
      props.onClose();
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={() => {
        if (!isPending) props.onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-carbon/70 p-0 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto border border-slate-gray/30 bg-white p-5 sm:p-7"
      >
        <div className="mb-6 flex items-start justify-between gap-4 border-b border-slate-gray/20 pb-4">
          <div>
            <p className="font-display text-xs uppercase tracking-[0.25em] text-gold">
              {props.mode === "create"
                ? `Nuevo subnodo · Nivel ${props.parent.depth + 1}`
                : `Editar · Nivel ${editNode?.depth ?? 1}`}
            </p>
            <h2
              id={headingId}
              className="mt-1 font-display text-xl uppercase tracking-wide text-deep sm:text-2xl"
            >
              {props.mode === "create"
                ? `En «${props.parent.title}»`
                : editNode?.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={props.onClose}
            disabled={isPending}
            aria-label="Cerrar ventana"
            className="px-2 py-1 text-sm text-slate-blue transition-colors hover:text-gold disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="node-title"
              className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
            >
              Título
            </label>
            <input
              id="node-title"
              type="text"
              required
              maxLength={140}
              disabled={isPending}
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              className="w-full border border-slate-gray/40 bg-paper px-3.5 py-2.5 text-sm text-carbon focus:border-gold focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="node-slug"
              className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
            >
              Slug (URL)
            </label>
            <input
              id="node-slug"
              type="text"
              required={!isRoot}
              disabled={isRoot || isPending}
              pattern="^[a-z0-9]+(-[a-z0-9]+)*$"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase());
              }}
              placeholder="ejemplo-proyecto"
              className="w-full border border-slate-gray/40 bg-paper px-3.5 py-2.5 text-sm text-carbon focus:border-gold focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
            <p className="mt-1 text-xs text-slate-gray">
              {isRoot
                ? "Sección raíz fija (slug y ubicación protegidos)."
                : "Solo minúsculas, números y guiones."}
            </p>
          </div>

          {isEdit && !isRoot && (
            <div>
              <label
                htmlFor="node-parent"
                className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
              >
                Ubicación (nodo padre)
              </label>
              <select
                id="node-parent"
                disabled={isPending}
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full border border-slate-gray/40 bg-paper px-3.5 py-2.5 text-sm text-carbon focus:border-gold focus:outline-none disabled:opacity-60"
              >
                {parentCandidates.map((c) => (
                  <option key={c.node.id} value={c.node.id}>
                    {c.pathLabel} (Nivel {c.node.depth})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="node-description"
              className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
            >
              Descripción (opcional)
            </label>
            <textarea
              id="node-description"
              rows={3}
              maxLength={2000}
              disabled={isPending}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-slate-gray/40 bg-paper px-3.5 py-2.5 text-sm text-carbon focus:border-gold focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="node-status"
              className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
            >
              Estado
            </label>
            <select
              id="node-status"
              disabled={isPending}
              value={status}
              onChange={(e) => setStatus(e.target.value as NodeStatus)}
              className="w-full border border-slate-gray/40 bg-paper px-3.5 py-2.5 text-sm text-carbon focus:border-gold focus:outline-none disabled:opacity-60"
            >
              <option value="draft">Borrador</option>
              <option value="published">Publicado</option>
              <option value="archived">Archivado</option>
            </select>
          </div>

          <fieldset className="border border-slate-gray/25 p-4">
            <legend className="px-2 font-display text-xs uppercase tracking-widest text-slate-blue">
              Ficha técnica opcional
            </legend>

            <div className="mb-3 flex flex-wrap gap-1.5">
              {QUICK_FIELDS.map((field) => (
                <button
                  key={field}
                  type="button"
                  disabled={isPending}
                  onClick={() => addTechRow(field)}
                  className="border border-slate-gray/30 bg-paper px-2.5 py-1 text-xs text-slate-blue transition-colors hover:border-gold hover:text-deep disabled:opacity-50"
                >
                  + {field}
                </button>
              ))}
              <button
                type="button"
                disabled={isPending}
                onClick={() => addTechRow("")}
                className="border border-dashed border-gold/70 px-2.5 py-1 text-xs text-deep transition-colors hover:bg-gold/10 disabled:opacity-50"
              >
                + Añadir campo
              </button>
            </div>

            {techRows.length === 0 ? (
              <p className="text-xs text-slate-gray">
                Sin campos de ficha técnica. Puedes agregarlos si aplica a este
                elemento.
              </p>
            ) : (
              <div className="space-y-2">
                {techRows.map((row) => (
                  <div
                    key={row.rowId}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.4fr_auto]"
                  >
                    <input
                      type="text"
                      placeholder="Campo (ej. Área)"
                      aria-label="Nombre del campo técnico"
                      disabled={isPending}
                      value={row.key}
                      onChange={(e) =>
                        updateTechRow(row.rowId, "key", e.target.value)
                      }
                      className="border border-slate-gray/40 bg-paper px-3 py-2 text-xs text-carbon focus:border-gold focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Valor (ej. 240 m²)"
                      aria-label="Valor del campo técnico"
                      disabled={isPending}
                      value={row.value}
                      onChange={(e) =>
                        updateTechRow(row.rowId, "value", e.target.value)
                      }
                      className="border border-slate-gray/40 bg-paper px-3 py-2 text-xs text-carbon focus:border-gold focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => removeTechRow(row.rowId)}
                      aria-label="Quitar campo"
                      className="border border-slate-gray/30 px-2.5 py-2 text-xs text-slate-blue transition-colors hover:border-red-300 hover:text-red-700"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </fieldset>

          {error && (
            <p
              role="alert"
              className="border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-gray/20 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={isPending}
              onClick={props.onClose}
              className="border border-slate-gray/40 px-5 py-2.5 font-display text-xs uppercase tracking-widest text-slate-blue transition-colors hover:border-deep hover:text-deep disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="bg-deep px-6 py-2.5 font-display text-xs uppercase tracking-widest text-white transition-colors hover:bg-gold hover:text-carbon disabled:opacity-60"
            >
              {isPending ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
