"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DbNode } from "@/features/nodes/types";
import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";
import {
  deleteMediaAction,
  moveMediaAction,
  registerMediaAction,
  reorderMediaAction,
  replaceMediaFileAction,
  setNodeCoverAction,
  updateMediaMetaAction,
} from "../actions";
import {
  optimizeImageToWebP,
  validateImageFile,
  validatePdfFile,
} from "../image-optimizer";
import { renderPdfFirstPageToFile } from "../pdf-cover";
import type { NodeDestination } from "../queries";
import type { AdminMediaItem, DbMedia } from "../types";
import { mediaVersionToken } from "../version";
import {
  ImageEditorModal,
  type ImageEditorResult,
} from "./ImageEditorModal";

type PendingImage = {
  key: string;
  file: File;
  previewUrl: string;
  edited: boolean;
};

type EditorTarget =
  | { mode: "pending-image"; key: string; file: File }
  | { mode: "pending-cover"; file: File }
  | { mode: "uploaded"; item: DbMedia; url: string };

function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, "");
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function getEditProxyUrl(item: DbMedia): string {
  const ver = mediaVersionToken(
    item.kind === "pdf" ? item.cover_path : item.storage_path,
  );
  const base =
    item.kind === "pdf" ? `/media/${item.id}/cover` : `/media/${item.id}/file`;
  return `${base}?proxy=1&v=${ver}`;
}

function MediaCard({
  item,
  index,
  total,
  isCover,
  selected,
  canMove,
  nodeId,
  disabled,
  onError,
  onToggleSelect,
  onRequestMove,
  onRequestEdit,
  onRequestDelete,
}: {
  item: AdminMediaItem;
  index: number;
  total: number;
  isCover: boolean;
  selected: boolean;
  canMove: boolean;
  nodeId: string;
  disabled: boolean;
  onError: (msg: string) => void;
  onToggleSelect: (id: string) => void;
  onRequestMove: (item: DbMedia) => void;
  onRequestEdit: (item: DbMedia, url: string) => void;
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
  const thumbSrc = item.previewUrl;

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
    <li
      className={`flex flex-col border bg-white transition-colors ${
        selected
          ? "border-gold ring-1 ring-gold"
          : "border-slate-gray/25"
      }`}
    >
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
        {canMove && (
          <label className="absolute right-2 top-2 inline-flex cursor-pointer items-center gap-1.5 bg-white/90 px-2 py-1 text-[10px] uppercase tracking-wider text-deep shadow-xs">
            <input
              type="checkbox"
              checked={selected}
              disabled={busy}
              onChange={() => onToggleSelect(item.id)}
              aria-label={`Seleccionar ${item.title || item.alt || "archivo"}`}
              className="h-3.5 w-3.5 accent-deep"
            />
            <span>Elegir</span>
          </label>
        )}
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
            onClick={() => onRequestEdit(item, getEditProxyUrl(item))}
            className="border border-slate-gray/35 px-2.5 py-1 text-[11px] uppercase tracking-wider text-deep transition-colors hover:border-gold hover:text-gold disabled:opacity-50"
          >
            {item.kind === "pdf" ? "Editar portada" : "Editar imagen"}
          </button>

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

          {canMove && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onRequestMove(item)}
              className="border border-slate-gray/35 px-2.5 py-1 text-[11px] uppercase tracking-wider text-deep transition-colors hover:border-gold hover:text-gold disabled:opacity-50"
            >
              Mover
            </button>
          )}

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
  destinations,
}: {
  node: DbNode;
  media: AdminMediaItem[];
  destinations: NodeDestination[];
}) {
  const router = useRouter();
  const dialogTitleId = useId();
  const moveDialogTitleId = useId();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<"images" | "pdf">("images");
  const [selectedImages, setSelectedImages] = useState<PendingImage[]>([]);
  const [baseAlt, setBaseAlt] = useState("");
  const [pdfTitle, setPdfTitle] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [coverEdited, setCoverEdited] = useState(false);
  const [coverSource, setCoverSource] = useState<"none" | "manual" | "auto">("none");
  const [generatingCover, setGeneratingCover] = useState(false);
  const pdfRenderTokenRef = useRef(0);

  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [editorTarget, setEditorTarget] = useState<EditorTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DbMedia | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const [selectedMediaIds, setSelectedMediaIds] = useState<Set<string>>(new Set());
  const [bulkTargetNodeId, setBulkTargetNodeId] = useState<string>(
    () => destinations[0]?.id ?? "",
  );
  const [moveSingleTarget, setMoveSingleTarget] = useState<DbMedia | null>(null);
  const [singleTargetNodeId, setSingleTargetNodeId] = useState<string>(
    () => destinations[0]?.id ?? "",
  );
  const [moveNotice, setMoveNotice] = useState<{
    count: number;
    targetId: string;
    targetTitle: string;
  } | null>(null);
  const [isMoving, startMove] = useTransition();

  const pendingUrlsRef = useRef<string[]>([]);
  useEffect(() => {
    pendingUrlsRef.current = selectedImages.map((item) => item.previewUrl);
  }, [selectedImages]);

  useEffect(() => {
    return () => {
      for (const url of pendingUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  useEffect(() => {
    if (!coverFile) {
      setCoverPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setCoverPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  useEffect(() => {
    if (!deleteTarget && !moveSingleTarget) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (deleteTarget && !isDeleting) setDeleteTarget(null);
      if (moveSingleTarget && !isMoving) setMoveSingleTarget(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [deleteTarget, isDeleting, moveSingleTarget, isMoving]);

  useEffect(() => {
    const validIds = new Set(media.map((m) => m.id));
    setSelectedMediaIds((prev) => {
      let changed = false;
      const next = new Set<string>();
      for (const id of prev) {
        if (validIds.has(id)) next.add(id);
        else changed = true;
      }
      return changed ? next : prev;
    });
  }, [media]);

  useEffect(() => {
    const firstId = destinations[0]?.id ?? "";
    const validDest = new Set(destinations.map((d) => d.id));
    setBulkTargetNodeId((prev) => (validDest.has(prev) ? prev : firstId));
    setSingleTargetNodeId((prev) => (validDest.has(prev) ? prev : firstId));
  }, [destinations]);

  const handleSelectImages = (files: FileList | null) => {
    const nextFiles = Array.from(files ?? []);
    setSelectedImages((prev) => {
      for (const item of prev) URL.revokeObjectURL(item.previewUrl);
      return nextFiles.map((file) => ({
        key: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        edited: false,
      }));
    });
  };

  const removePendingImage = (key: string) => {
    setSelectedImages((prev) => {
      const removed = prev.find((item) => item.key === key);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      const next = prev.filter((item) => item.key !== key);
      if (next.length === 0 && imageInputRef.current) {
        imageInputRef.current.value = "";
      }
      return next;
    });
  };

  const handleImagesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    if (selectedImages.length === 0) {
      setErrors(["Selecciona al menos una imagen."]);
      return;
    }

    const validationErrors = selectedImages
      .map((entry) => validateImageFile(entry.file))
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
        const entry = selectedImages[i]!;
        setProgressText(
          `Optimizando y subiendo ${i + 1} de ${selectedImages.length}...`,
        );

        try {
          let payloadBlob: Blob;
          let ext: string;
          let contentType: string;

          if (entry.edited) {
            payloadBlob = entry.file;
            ext = entry.file.type === "image/jpeg" ? "jpg" : "webp";
            contentType = entry.file.type || "image/webp";
          } else {
            const optimized = await optimizeImageToWebP(entry.file);
            payloadBlob = optimized.blob;
            ext = optimized.ext;
            contentType = optimized.contentType;
          }

          const storagePath = `nodes/${node.id}/${crypto.randomUUID()}.${ext}`;
          const { error: uploadError } = await supabase.storage
            .from("media")
            .upload(storagePath, payloadBlob, {
              contentType,
              upsert: false,
            });

          if (uploadError) {
            uploadErrors.push(`${entry.file.name}: ${uploadError.message}`);
            continue;
          }

          const alt = trimmedAlt
            ? selectedImages.length > 1
              ? `${trimmedAlt} (${i + 1})`
              : trimmedAlt
            : stripExtension(entry.file.name);

          const reg = await registerMediaAction({
            nodeId: node.id,
            kind: "image",
            storagePath,
            alt,
          });

          if (!reg.ok) {
            uploadErrors.push(
              `${entry.file.name}: ${reg.error ?? "error al registrar"}`,
            );
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Error inesperado.";
          uploadErrors.push(`${entry.file.name}: ${msg}`);
        }
      }
    } finally {
      setUploading(false);
      setProgressText(null);
    }

    setSelectedImages((prev) => {
      for (const item of prev) URL.revokeObjectURL(item.previewUrl);
      return [];
    });
    setBaseAlt("");
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (uploadErrors.length > 0) setErrors(uploadErrors);
    router.refresh();
  };

  const generateAutoCover = async (file: File) => {
    const token = ++pdfRenderTokenRef.current;
    const pdfErr = validatePdfFile(file);
    if (pdfErr) {
      setErrors([pdfErr]);
      return;
    }

    setGeneratingCover(true);
    setErrors([]);
    try {
      const generated = await renderPdfFirstPageToFile(file);
      if (pdfRenderTokenRef.current !== token) return;
      setCoverFile(generated);
      setCoverSource("auto");
      setCoverEdited(true);
    } catch {
      if (pdfRenderTokenRef.current !== token) return;
      setCoverFile(null);
      setCoverSource("none");
      setCoverEdited(false);
      setErrors([
        "No se pudo generar la portada automática desde este PDF. Adjunta una imagen de portada manualmente.",
      ]);
    } finally {
      if (pdfRenderTokenRef.current === token) {
        setGeneratingCover(false);
      }
    }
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

    const pdfErr = validatePdfFile(pdfFile);
    const coverErr = coverFile ? validateImageFile(coverFile) : null;
    if (pdfErr || coverErr) {
      setErrors([pdfErr, coverErr].filter((m): m is string => Boolean(m)));
      return;
    }

    setUploading(true);
    setProgressText(
      coverFile
        ? "Optimizando portada y subiendo PDF..."
        : "Generando portada desde la primera página y subiendo PDF...",
    );
    try {
      const supabase = createSupabaseBrowserClient();
      let activeCover = coverFile;
      let isAlreadyOptimized = coverEdited;

      if (!activeCover) {
        try {
          activeCover = await renderPdfFirstPageToFile(pdfFile);
          isAlreadyOptimized = true;
        } catch {
          setErrors([
            "No se pudo generar la portada automática desde este PDF. Adjunta una imagen de portada manualmente.",
          ]);
          return;
        }
      }

      let coverBlob: Blob;
      let coverExt: string;
      let coverType: string;

      if (isAlreadyOptimized) {
        coverBlob = activeCover;
        coverExt = activeCover.type === "image/jpeg" ? "jpg" : "webp";
        coverType = activeCover.type || "image/webp";
      } else {
        const coverOpt = await optimizeImageToWebP(activeCover);
        coverBlob = coverOpt.blob;
        coverExt = coverOpt.ext;
        coverType = coverOpt.contentType;
      }

      const pdfPath = `nodes/${node.id}/${crypto.randomUUID()}.pdf`;
      const coverPath = `nodes/${node.id}/covers/${crypto.randomUUID()}.${coverExt}`;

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
        .upload(coverPath, coverBlob, {
          contentType: coverType,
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

      pdfRenderTokenRef.current++;
      setPdfTitle("");
      setPdfFile(null);
      setCoverFile(null);
      setCoverEdited(false);
      setCoverSource("none");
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

  const handleEditorApply = async (result: ImageEditorResult) => {
    if (!editorTarget) return;

    if (editorTarget.mode === "pending-image") {
      const nextFile = new File([result.blob], result.fileName, {
        type: result.contentType,
      });
      setSelectedImages((prev) =>
        prev.map((entry) => {
          if (entry.key !== editorTarget.key) return entry;
          URL.revokeObjectURL(entry.previewUrl);
          return {
            ...entry,
            file: nextFile,
            previewUrl: URL.createObjectURL(nextFile),
            edited: true,
          };
        }),
      );
      setEditorTarget(null);
      return;
    }

    if (editorTarget.mode === "pending-cover") {
      const nextFile = new File([result.blob], result.fileName, {
        type: result.contentType,
      });
      setCoverFile(nextFile);
      setCoverEdited(true);
      setEditorTarget(null);
      return;
    }

    const { item } = editorTarget;
    const isPdf = item.kind === "pdf";
    const newPath = isPdf
      ? `nodes/${node.id}/covers/${crypto.randomUUID()}.${result.ext}`
      : `nodes/${node.id}/${crypto.randomUUID()}.${result.ext}`;

    const supabase = createSupabaseBrowserClient();
    const { error: uploadError } = await supabase.storage
      .from("media")
      .upload(newPath, result.blob, {
        contentType: result.contentType,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`No se pudo subir la imagen editada: ${uploadError.message}`);
    }

    const replaced = await replaceMediaFileAction({
      id: item.id,
      target: isPdf ? "cover" : "file",
      newPath,
    });

    if (!replaced.ok) {
      throw new Error(replaced.error ?? "No se pudo guardar el cambio.");
    }

    setEditorTarget(null);
    router.refresh();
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

  const toggleMediaSelection = (id: string) => {
    setSelectedMediaIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedMediaIds.size === media.length) {
      setSelectedMediaIds(new Set());
    } else {
      setSelectedMediaIds(new Set(media.map((m) => m.id)));
    }
  };

  const executeMove = (
    mediaIds: string[],
    targetNodeId: string,
    onSuccess?: () => void,
  ) => {
    if (mediaIds.length === 0 || !targetNodeId) return;
    setErrors([]);
    setMoveNotice(null);
    startMove(async () => {
      const res = await moveMediaAction({ mediaIds, targetNodeId });
      if (!res.ok) {
        setErrors([res.error ?? "No se pudieron transferir los archivos."]);
        return;
      }
      setSelectedMediaIds((prev) => {
        const next = new Set(prev);
        for (const id of mediaIds) next.delete(id);
        return next;
      });
      setMoveNotice({
        count: res.movedCount ?? mediaIds.length,
        targetId: targetNodeId,
        targetTitle: res.targetTitle ?? "nodo destino",
      });
      onSuccess?.();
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
          <form
            key="images-form"
            onSubmit={handleImagesSubmit}
            className="space-y-4"
          >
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
                onChange={(e) => handleSelectImages(e.target.files)}
                className="block w-full border border-slate-gray/35 bg-paper px-3 py-2 text-xs text-carbon file:mr-3 file:border-0 file:bg-deep file:px-3 file:py-1.5 file:font-display file:text-xs file:uppercase file:tracking-wider file:text-white"
              />
              <p className="mt-1 text-xs text-slate-gray">
                Puedes rotar o recortar cada imagen antes de subirla. Se
                optimizan a WebP automáticamente.
              </p>
            </div>

            {selectedImages.length > 0 && (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {selectedImages.map((entry) => (
                  <li
                    key={entry.key}
                    className="flex items-center gap-3 border border-slate-gray/25 bg-paper p-2.5"
                  >
                    <img
                      src={entry.previewUrl}
                      alt={entry.file.name}
                      className="h-14 w-16 shrink-0 bg-slate-gray/10 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs text-deep">
                        {entry.file.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-gray">
                        <span>{formatSize(entry.file.size)}</span>
                        {entry.edited && (
                          <span className="border border-gold/60 bg-gold/15 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-deep">
                            Editada
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() =>
                            setEditorTarget({
                              mode: "pending-image",
                              key: entry.key,
                              file: entry.file,
                            })
                          }
                          className="border border-slate-gray/35 bg-white px-2 py-0.5 text-[11px] text-deep hover:border-gold disabled:opacity-50"
                        >
                          Rotar / Recortar
                        </button>
                        <button
                          type="button"
                          disabled={uploading}
                          aria-label={`Quitar ${entry.file.name}`}
                          onClick={() => removePendingImage(entry.key)}
                          className="px-1.5 py-0.5 text-xs text-slate-blue hover:text-red-700 disabled:opacity-50"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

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
          <form
            key="pdf-form"
            onSubmit={handlePdfSubmit}
            className="space-y-4"
          >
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
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setPdfFile(file);
                    if (!file) {
                      pdfRenderTokenRef.current++;
                      setGeneratingCover(false);
                      if (coverSource === "auto") {
                        setCoverFile(null);
                        setCoverSource("none");
                        setCoverEdited(false);
                      }
                      return;
                    }
                    if (coverSource !== "manual") {
                      void generateAutoCover(file);
                    }
                  }}
                  className="block w-full border border-slate-gray/35 bg-paper px-3 py-2 text-xs text-carbon file:mr-3 file:border-0 file:bg-deep file:px-3 file:py-1.5 file:font-display file:text-xs file:uppercase file:tracking-wider file:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="pdf-cover"
                  className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
                >
                  Imagen de portada (opcional)
                </label>
                <input
                  ref={coverInputRef}
                  id="pdf-cover"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    if (file) {
                      pdfRenderTokenRef.current++;
                      setGeneratingCover(false);
                      setCoverFile(file);
                      setCoverSource("manual");
                      setCoverEdited(false);
                    } else {
                      setCoverFile(null);
                      setCoverSource("none");
                      setCoverEdited(false);
                      if (pdfFile) {
                        void generateAutoCover(pdfFile);
                      }
                    }
                  }}
                  className="block w-full border border-slate-gray/35 bg-paper px-3 py-2 text-xs text-carbon file:mr-3 file:border-0 file:bg-deep file:px-3 file:py-1.5 file:font-display file:text-xs file:uppercase file:tracking-wider file:text-white"
                />
                <p className="mt-1 text-xs text-slate-gray">
                  Si la dejas vacía, se usará automáticamente la primera página
                  del PDF.
                </p>
              </div>
            </div>

            {generatingCover && (
              <p role="status" className="text-xs text-slate-blue">
                Generando vista previa de la primera página...
              </p>
            )}

            {coverFile && coverPreviewUrl && (
              <div className="flex flex-wrap items-center gap-3 border border-slate-gray/25 bg-paper p-2.5">
                <img
                  src={coverPreviewUrl}
                  alt={coverFile.name}
                  className="h-14 w-16 shrink-0 bg-slate-gray/10 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-deep">{coverFile.name}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-gray">
                    <span>{formatSize(coverFile.size)}</span>
                    {coverSource === "auto" && (
                      <span className="border border-slate-gray/40 bg-white px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-deep">
                        Automática (pág. 1)
                      </span>
                    )}
                    {coverSource === "manual" && coverEdited && (
                      <span className="border border-gold/60 bg-gold/15 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-deep">
                        Editada
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {coverSource === "manual" && pdfFile && (
                    <button
                      type="button"
                      disabled={uploading || generatingCover}
                      onClick={() => {
                        if (coverInputRef.current) coverInputRef.current.value = "";
                        void generateAutoCover(pdfFile);
                      }}
                      className="border border-slate-gray/35 bg-white px-2.5 py-1.5 text-xs text-slate-blue hover:border-deep hover:text-deep disabled:opacity-50"
                    >
                      Usar pág. 1 del PDF
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={uploading || generatingCover}
                    onClick={() =>
                      setEditorTarget({ mode: "pending-cover", file: coverFile })
                    }
                    className="border border-slate-gray/35 bg-white px-3 py-1.5 text-xs text-deep hover:border-gold disabled:opacity-50"
                  >
                    Rotar / Recortar portada
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={uploading || generatingCover}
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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl uppercase tracking-wide text-deep">
            Archivos cargados ({media.length})
          </h2>

          {media.length > 0 && destinations.length > 0 && (
            <button
              type="button"
              disabled={uploading || isMoving}
              onClick={toggleSelectAll}
              className="border border-slate-gray/35 bg-white px-3 py-1.5 font-display text-[11px] uppercase tracking-wider text-slate-blue transition-colors hover:border-gold hover:text-deep disabled:opacity-50"
            >
              {selectedMediaIds.size === media.length
                ? "Quitar selección"
                : "Seleccionar todos"}
            </button>
          )}
        </div>

        {moveNotice && (
          <div
            role="status"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-900"
          >
            <span>
              Se{" "}
              {moveNotice.count === 1 ? "transfirió 1 archivo" : `transfirieron ${moveNotice.count} archivos`}{" "}
              a <strong>{moveNotice.targetTitle}</strong>.
            </span>
            <Link
              href={`/admin/nodes/${moveNotice.targetId}`}
              className="font-display uppercase tracking-wider text-deep underline hover:text-gold"
            >
              Ir a «{moveNotice.targetTitle}» →
            </Link>
          </div>
        )}

        {selectedMediaIds.size > 0 && destinations.length > 0 && (
          <div className="mb-5 flex flex-col gap-3 border border-gold/60 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-display text-xs uppercase tracking-wider text-deep">
              {selectedMediaIds.size}{" "}
              {selectedMediaIds.size === 1
                ? "archivo seleccionado"
                : "archivos seleccionados"}
            </span>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <select
                aria-label="Nodo destino para transferir archivos seleccionados"
                disabled={isMoving}
                value={bulkTargetNodeId}
                onChange={(e) => setBulkTargetNodeId(e.target.value)}
                className="border border-slate-gray/35 bg-paper px-3 py-2 text-xs text-carbon focus:border-gold focus:outline-none"
              >
                {destinations.map((dest) => (
                  <option key={dest.id} value={dest.id}>
                    {dest.pathLabel} (N{dest.depth})
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={isMoving || !bulkTargetNodeId}
                onClick={() =>
                  executeMove(Array.from(selectedMediaIds), bulkTargetNodeId)
                }
                className="bg-deep px-4 py-2 font-display text-xs uppercase tracking-widest text-white transition-colors hover:bg-gold hover:text-carbon disabled:opacity-50"
              >
                {isMoving ? "Transfiriendo..." : "Mover a nodo"}
              </button>
            </div>
          </div>
        )}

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
                selected={selectedMediaIds.has(item.id)}
                canMove={destinations.length > 0}
                nodeId={node.id}
                disabled={uploading || isMoving}
                onError={(msg) => setErrors([msg])}
                onToggleSelect={toggleMediaSelection}
                onRequestMove={(targetItem) => {
                  setSingleTargetNodeId(
                    bulkTargetNodeId || destinations[0]?.id || "",
                  );
                  setMoveSingleTarget(targetItem);
                }}
                onRequestEdit={(targetItem, url) =>
                  setEditorTarget({ mode: "uploaded", item: targetItem, url })
                }
                onRequestDelete={setDeleteTarget}
              />
            ))}
          </ul>
        )}
      </section>

      {editorTarget && (
        <ImageEditorModal
          source={
            editorTarget.mode === "uploaded"
              ? {
                  kind: "url",
                  url: editorTarget.url,
                  fileName:
                    editorTarget.item.title ||
                    editorTarget.item.alt ||
                    "imagen",
                }
              : { kind: "file", file: editorTarget.file }
          }
          title={
            editorTarget.mode === "pending-cover" ||
            (editorTarget.mode === "uploaded" &&
              editorTarget.item.kind === "pdf")
              ? "Editar portada"
              : "Editar imagen"
          }
          confirmLabel={
            editorTarget.mode === "uploaded" ? "Guardar cambios" : "Aplicar"
          }
          onCancel={() => setEditorTarget(null)}
          onApply={handleEditorApply}
        />
      )}

      {moveSingleTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={moveDialogTitleId}
          onClick={() => {
            if (!isMoving) setMoveSingleTarget(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-carbon/70 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md border border-slate-gray/30 bg-white p-6"
          >
            <p className="font-display text-xs uppercase tracking-[0.25em] text-gold">
              Transferir archivo
            </p>
            <h3
              id={moveDialogTitleId}
              className="mt-2 font-display text-xl uppercase tracking-wide text-deep"
            >
              Mover «{moveSingleTarget.title || moveSingleTarget.alt || "archivo"}»
            </h3>
            <p className="mt-2 text-xs text-slate-blue">
              El archivo se reasignará directamente al nodo elegido sin volver a
              subirse.
            </p>

            <div className="mt-4">
              <label
                htmlFor="single-move-target"
                className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
              >
                Nodo destino
              </label>
              <select
                id="single-move-target"
                disabled={isMoving}
                value={singleTargetNodeId}
                onChange={(e) => setSingleTargetNodeId(e.target.value)}
                className="w-full border border-slate-gray/40 bg-paper px-3 py-2 text-sm text-carbon focus:border-gold focus:outline-none"
              >
                {destinations.map((dest) => (
                  <option key={dest.id} value={dest.id}>
                    {dest.pathLabel} (N{dest.depth})
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isMoving}
                onClick={() => setMoveSingleTarget(null)}
                className="border border-slate-gray/40 px-4 py-2 font-display text-xs uppercase tracking-widest text-slate-blue hover:border-deep hover:text-deep disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isMoving || !singleTargetNodeId}
                onClick={() =>
                  executeMove([moveSingleTarget.id], singleTargetNodeId, () =>
                    setMoveSingleTarget(null),
                  )
                }
                className="bg-deep px-5 py-2 font-display text-xs uppercase tracking-widest text-white transition-colors hover:bg-gold hover:text-carbon disabled:opacity-60"
              >
                {isMoving ? "Transfiriendo..." : "Transferir"}
              </button>
            </div>
          </div>
        </div>
      )}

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
