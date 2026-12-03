"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DbNode } from "@/features/nodes/types";
import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";
import {
  deleteMediaAction,
  registerMediaAction,
  reorderMediaAction,
  setNodeCoverAction,
  updateMediaMetaAction,
} from "../actions";
import {
  optimizeImageToWebP,
  validateImageFile,
  validatePdfFile,
} from "../image-optimizer";
import type { DbMedia } from "../types";

function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, "");
}

function MediaCard({
  item,
  index,
  total,
  isCover,
  nodeId,
  disabled,
  onError,
  onRequestDelete,
}: {
  item: DbMedia;
  index: number;
  total: number;
  isCover: boolean;
  nodeId: string;
  disabled: boolean;
  onError: (msg: string) => void;
  onRequestDelete: (item: DbMedia) => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(item.title ?? "");
  const [alt, setAlt] = useState(item.alt ?? "");
  const [savedFlag, setSavedFlag] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setTitle(item.title ?? "");
    setAlt(item.alt ?? "");
  }, [item.title, item.alt]);

  const busy = disabled || isPending;
  const thumbSrc =
    item.kind === "pdf" ? `/media/${item.id}/cover` : `/media/${item.id}/file`;

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedFlag(false);
    startTransition(async () => {
      const res = await updateMediaMetaAction({ id: item.id, title, alt });
      if (!res.ok) {
        onError(res.error ?? "No se pudo actualizar.");
        return;
      }
      setSavedFlag(true);
      router.refresh();
    });
  };

  const handleReorder = (direction: "up" | "down") => {
    startTransition(async () => {
      const res = await reorderMediaAction(item.id, direction);
      if (!res.ok) {
        onError(res.error ?? "No se pudo reordenar.");
        return;
      }
      router.refresh();
    });
  };

  const handleCoverToggle = () => {
    startTransition(async () => {
      const res = await setNodeCoverAction(nodeId, isCover ? null : item.id);
      if (!res.ok) {
        onError(res.error ?? "No se pudo actualizar la portada.");
        return;
      }
      router.refresh();
    });
  };

  return (
    <li className="flex flex-col border border-slate-gray/25 bg-white">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-gray/10">
        {/* Se usa <img> nativo para enviar cookies del admin en borradores privados */}
        <img
          src={thumbSrc}
          alt={item.alt || item.title || "Archivo multimedia"}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
          <span className="bg-deep/90 px-2 py-0.5 font-display text-[10px] uppercase tracking-widest text-white">
            {item.kind === "pdf" ? "PDF" : "Imagen"}
          </span>
          {isCover && (
            <span className="bg-gold px-2 py-0.5 font-display text-[10px] uppercase tracking-widest text-carbon">
              ★ Portada
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <form onSubmit={handleSaveMeta} className="space-y-2.5">
          <div>
            <label
              htmlFor={`title-${item.id}`}
              className="mb-1 block text-[11px] uppercase tracking-wider text-slate-blue"
            >
              {item.kind === "pdf" ? "Título del documento" : "Pie / título (opcional)"}
            </label>
            <input
              id={`title-${item.id}`}
              type="text"
              maxLength={160}
              disabled={busy}
              value={title}
              onChange={(e) => {
                setSavedFlag(false);
                setTitle(e.target.value);
              }}
              className="w-full border border-slate-gray/35 bg-paper px-2.5 py-1.5 text-xs text-carbon focus:border-gold focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor={`alt-${item.id}`}
              className="mb-1 block text-[11px] uppercase tracking-wider text-slate-blue"
            >
              Texto alternativo (alt)
            </label>
            <input
              id={`alt-${item.id}`}
              type="text"
              maxLength={300}
              disabled={busy}
              value={alt}
              onChange={(e) => {
                setSavedFlag(false);
                setAlt(e.target.value);
              }}
              className="w-full border border-slate-gray/35 bg-paper px-2.5 py-1.5 text-xs text-carbon focus:border-gold focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="submit"
              disabled={busy}
              className="border border-deep px-3 py-1.5 font-display text-[11px] uppercase tracking-wider text-deep transition-colors hover:bg-deep hover:text-white disabled:opacity-50"
            >
              Guardar datos
            </button>
            {savedFlag && (
              <span className="text-[11px] text-emerald-700">Guardado</span>
            )}
          </div>
        </form>

        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-gray/15 pt-3">
          <div className="flex items-center">
            <button
              type="button"
              disabled={busy || index === 0}
              aria-label="Mover arriba"
              onClick={() => handleReorder("up")}
              className="border border-slate-gray/30 px-2.5 py-1 text-xs text-slate-blue hover:border-gold hover:text-deep disabled:opacity-40"
            >
              ↑
            </button>
            <button
              type="button"
              disabled={busy || index === total - 1}
              aria-label="Mover abajo"
              onClick={() => handleReorder("down")}
              className="-ml-px border border-slate-gray/30 px-2.5 py-1 text-xs text-slate-blue hover:border-gold hover:text-deep disabled:opacity-40"
            >
              ↓
            </button>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleCoverToggle}
            className={`border px-2.5 py-1 text-[11px] uppercase tracking-wider transition-colors disabled:opacity-50 ${
              isCover
                ? "border-gold bg-gold/15 text-deep"
                : "border-slate-gray/35 text-slate-blue hover:border-gold hover:text-deep"
            }`}
          >
            {isCover ? "Quitar portada" : "Usar como portada"}
          </button>

          {item.kind === "pdf" && (
            <a
              href={`/media/${item.id}/file`}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-slate-gray/35 px-2.5 py-1 text-[11px] uppercase tracking-wider text-deep transition-colors hover:border-gold hover:text-gold"
            >
              Abrir PDF ↗
            </a>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => onRequestDelete(item)}
            className="ml-auto border border-red-200 px-2.5 py-1 text-[11px] uppercase tracking-wider text-red-700 transition-colors hover:border-red-400 hover:bg-red-50 disabled:opacity-50"
          >
            Eliminar
          </button>
        </div>
      </div>
    </li>
  );
}

export function NodeMediaManager({
  node,
  media,
}: {
  node: DbNode;
  media: DbMedia[];
}) {
  const router = useRouter();
  const dialogTitleId = useId();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<"images" | "pdf">("images");
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [baseAlt, setBaseAlt] = useState("");
  const [pdfTitle, setPdfTitle] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<DbMedia | null>(null);
  const [isDeleting, startDelete] = useTransition();

  useEffect(() => {
    if (!deleteTarget) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDeleting) setDeleteTarget(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [deleteTarget, isDeleting]);

  const handleImagesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    if (selectedImages.length === 0) {
      setErrors(["Selecciona al menos una imagen."]);
      return;
    }

    const validationErrors = selectedImages
      .map(validateImageFile)
      .filter((msg): msg is string => Boolean(msg));

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setUploading(true);
    const uploadErrors: string[] = [];
    try {
      const supabase = createSupabaseBrowserClient();
      const trimmedAlt = baseAlt.trim();

      for (let i = 0; i < selectedImages.length; i++) {
        const file = selectedImages[i]!;
        setProgressText(
          `Optimizando y subiendo ${i + 1} de ${selectedImages.length}...`,
        );

        try {
          const optimized = await optimizeImageToWebP(file);
          const storagePath = `nodes/${node.id}/${crypto.randomUUID()}.${optimized.ext}`;
          const { error: uploadError } = await supabase.storage
            .from("media")
            .upload(storagePath, optimized.blob, {
              contentType: optimized.contentType,
              upsert: false,
            });

          if (uploadError) {
            uploadErrors.push(`${file.name}: ${uploadError.message}`);
            continue;
          }

          const alt = trimmedAlt
            ? selectedImages.length > 1
              ? `${trimmedAlt} (${i + 1})`
              : trimmedAlt
            : stripExtension(file.name);

          const reg = await registerMediaAction({
            nodeId: node.id,
            kind: "image",
            storagePath,
            alt,
          });

          if (!reg.ok) {
            uploadErrors.push(`${file.name}: ${reg.error ?? "error al registrar"}`);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Error inesperado.";
          uploadErrors.push(`${file.name}: ${msg}`);
        }
      }
    } finally {
      setUploading(false);
      setProgressText(null);
    }

    setSelectedImages([]);
    setBaseAlt("");
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (uploadErrors.length > 0) setErrors(uploadErrors);
    router.refresh();
  };

  const handlePdfSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    const trimmedTitle = pdfTitle.trim();
    if (!trimmedTitle) {
      setErrors(["El título del PDF es obligatorio."]);
      return;
    }
    if (!pdfFile) {
      setErrors(["Selecciona un archivo PDF."]);
      return;
    }
    if (!coverFile) {
      setErrors(["Selecciona la imagen de portada del PDF."]);
      return;
    }

    const pdfErr = validatePdfFile(pdfFile);
    const coverErr = validateImageFile(coverFile);
    if (pdfErr || coverErr) {
      setErrors([pdfErr, coverErr].filter((m): m is string => Boolean(m)));
      return;
    }

    setUploading(true);
    setProgressText("Optimizando portada y subiendo PDF...");
    try {
      const supabase = createSupabaseBrowserClient();
      const coverOpt = await optimizeImageToWebP(coverFile);
      const pdfPath = `nodes/${node.id}/${crypto.randomUUID()}.pdf`;
      const coverPath = `nodes/${node.id}/covers/${crypto.randomUUID()}.${coverOpt.ext}`;

      const { error: pdfUploadErr } = await supabase.storage
        .from("media")
        .upload(pdfPath, pdfFile, {
          contentType: "application/pdf",
          upsert: false,
        });

      if (pdfUploadErr) {
        setErrors([`Error al subir el PDF: ${pdfUploadErr.message}`]);
        return;
      }

      const { error: coverUploadErr } = await supabase.storage
        .from("media")
        .upload(coverPath, coverOpt.blob, {
          contentType: coverOpt.contentType,
          upsert: false,
        });

      if (coverUploadErr) {
        await supabase.storage.from("media").remove([pdfPath]);
        setErrors([`Error al subir la portada: ${coverUploadErr.message}`]);
        return;
      }

      const reg = await registerMediaAction({
        nodeId: node.id,
        kind: "pdf",
        storagePath: pdfPath,
        coverPath,
        title: trimmedTitle,
        alt: `Portada de ${trimmedTitle}`,
      });

      if (!reg.ok) {
        setErrors([reg.error ?? "No se pudo registrar el documento."]);
        return;
      }

      setPdfTitle("");
      setPdfFile(null);
      setCoverFile(null);
      if (pdfInputRef.current) pdfInputRef.current.value = "";
      if (coverInputRef.current) coverInputRef.current.value = "";
      router.refresh();
    } catch (err) {
      setErrors([
        err instanceof Error ? err.message : "Error inesperado al subir el PDF.",
      ]);
    } finally {
      setUploading(false);
      setProgressText(null);
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setErrors([]);
    startDelete(async () => {
      const res = await deleteMediaAction(deleteTarget.id);
      if (!res.ok) {
        setErrors([res.error ?? "No se pudo eliminar el archivo."]);
        return;
      }
      setDeleteTarget(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-10">
      <section className="border border-slate-gray/25 bg-white p-5 sm:p-6">
        <div className="mb-6 flex gap-2 border-b border-slate-gray/20 pb-4">
          <button
            type="button"
            disabled={uploading}
            onClick={() => {
              setErrors([]);
              setTab("images");
            }}
            className={`border px-4 py-2 font-display text-xs uppercase tracking-widest transition-colors ${
              tab === "images"
                ? "border-deep bg-deep text-white"
                : "border-slate-gray/35 text-slate-blue hover:border-gold hover:text-deep"
            }`}
          >
            Subir imágenes
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => {
              setErrors([]);
              setTab("pdf");
            }}
            className={`border px-4 py-2 font-display text-xs uppercase tracking-widest transition-colors ${
              tab === "pdf"
                ? "border-deep bg-deep text-white"
                : "border-slate-gray/35 text-slate-blue hover:border-gold hover:text-deep"
            }`}
          >
            Subir PDF
          </button>
        </div>

        {tab === "images" ? (
          <form key="images-form" onSubmit={handleImagesSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="upload-images"
                className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
              >
                Imágenes (JPG, PNG, WebP o AVIF · máx. 20 MB c/u)
              </label>
              <input
                ref={imageInputRef}
                id="upload-images"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={uploading}
                onChange={(e) =>
                  setSelectedImages(Array.from(e.target.files ?? []))
                }
                className="block w-full border border-slate-gray/35 bg-paper px-3 py-2 text-xs text-carbon file:mr-3 file:border-0 file:bg-deep file:px-3 file:py-1.5 file:font-display file:text-xs file:uppercase file:tracking-wider file:text-white"
              />
              <p className="mt-1 text-xs text-slate-gray">
                Se redimensionan y convierten a WebP automáticamente antes de
                subirse al bucket privado.
              </p>
            </div>

            <div>
              <label
                htmlFor="base-alt"
                className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
              >
                Texto alternativo base (opcional)
              </label>
              <input
                id="base-alt"
                type="text"
                maxLength={260}
                disabled={uploading}
                value={baseAlt}
                onChange={(e) => setBaseAlt(e.target.value)}
                placeholder="Ej. Fachada norte del proyecto"
                className="w-full border border-slate-gray/35 bg-paper px-3.5 py-2 text-sm text-carbon focus:border-gold focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={uploading || selectedImages.length === 0}
              className="bg-deep px-6 py-2.5 font-display text-xs uppercase tracking-widest text-white transition-colors hover:bg-gold hover:text-carbon disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading
                ? "Subiendo..."
                : `Subir ${selectedImages.length > 0 ? `(${selectedImages.length})` : ""}`}
            </button>
          </form>
        ) : (
          <form key="pdf-form" onSubmit={handlePdfSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="pdf-title"
                className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
              >
                Título del documento
              </label>
              <input
                id="pdf-title"
                type="text"
                required
                maxLength={160}
                disabled={uploading}
                value={pdfTitle}
                onChange={(e) => setPdfTitle(e.target.value)}
                placeholder="Ej. Estación Saint Pancras"
                className="w-full border border-slate-gray/35 bg-paper px-3.5 py-2 text-sm text-carbon focus:border-gold focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pdf-file"
                  className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
                >
                  Archivo PDF (máx. 25 MB)
                </label>
                <input
                  ref={pdfInputRef}
                  id="pdf-file"
                  type="file"
                  accept="application/pdf"
                  required
                  disabled={uploading}
                  onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                  className="block w-full border border-slate-gray/35 bg-paper px-3 py-2 text-xs text-carbon file:mr-3 file:border-0 file:bg-deep file:px-3 file:py-1.5 file:font-display file:text-xs file:uppercase file:tracking-wider file:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="pdf-cover"
                  className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
                >
                  Imagen de portada (obligatoria)
                </label>
                <input
                  ref={coverInputRef}
                  id="pdf-cover"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  required
                  disabled={uploading}
                  onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                  className="block w-full border border-slate-gray/35 bg-paper px-3 py-2 text-xs text-carbon file:mr-3 file:border-0 file:bg-deep file:px-3 file:py-1.5 file:font-display file:text-xs file:uppercase file:tracking-wider file:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="bg-deep px-6 py-2.5 font-display text-xs uppercase tracking-widest text-white transition-colors hover:bg-gold hover:text-carbon disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? "Subiendo..." : "Subir PDF"}
            </button>
          </form>
        )}

        {progressText && (
          <p role="status" className="mt-4 text-xs text-slate-blue">
            {progressText}
          </p>
        )}

        {errors.length > 0 && (
          <ul
            role="alert"
            className="mt-4 space-y-1 border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800"
          >
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-4 font-display text-xl uppercase tracking-wide text-deep">
          Archivos cargados ({media.length})
        </h2>

        {media.length === 0 ? (
          <div className="border border-dashed border-slate-gray/60 bg-white px-6 py-14 text-center text-sm text-slate-blue">
            Aún no hay imágenes ni PDFs en este nodo.
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {media.map((item, idx) => (
              <MediaCard
                key={item.id}
                item={item}
                index={idx}
                total={media.length}
                isCover={node.cover_media_id === item.id}
                nodeId={node.id}
                disabled={uploading}
                onError={(msg) => setErrors([msg])}
                onRequestDelete={setDeleteTarget}
              />
            ))}
          </ul>
        )}
      </section>

      {deleteTarget && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={dialogTitleId}
          onClick={() => {
            if (!isDeleting) setDeleteTarget(null);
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
            <h3
              id={dialogTitleId}
              className="mt-2 font-display text-xl uppercase tracking-wide text-deep"
            >
              Eliminar {deleteTarget.kind === "pdf" ? "documento" : "imagen"}
            </h3>
            <p className="mt-3 text-sm text-slate-blue">
              Se eliminará permanentemente de la base de datos y del bucket
              privado{" "}
              <strong className="text-deep">
                {deleteTarget.title || deleteTarget.alt || "este archivo"}
              </strong>
              .
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="border border-slate-gray/40 px-4 py-2 font-display text-xs uppercase tracking-widest text-slate-blue hover:border-deep hover:text-deep disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="bg-red-700 px-5 py-2 font-display text-xs uppercase tracking-widest text-white hover:bg-red-800 disabled:opacity-60"
              >
                {isDeleting ? "Eliminando..." : "Eliminar definitivamente"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
