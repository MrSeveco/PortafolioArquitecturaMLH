"use client";

import { useEffect, useId, useRef, useState } from "react";
import { exportCanvasToWebP } from "../image-optimizer";

export type ImageEditorSource =
  | { kind: "file"; file: File }
  | { kind: "url"; url: string; fileName: string };

export type ImageEditorResult = {
  blob: Blob;
  ext: "webp" | "jpg";
  contentType: "image/webp" | "image/jpeg";
  fileName: string;
};

type CropBox = { x: number; y: number; w: number; h: number };
type AspectPreset = "free" | "4:3" | "3:4" | "1:1" | "16:9";
type DragMode = "move" | "nw" | "ne" | "sw" | "se";

const ASPECT_OPTIONS: { id: AspectPreset; label: string; ratio: number | null }[] = [
  { id: "free", label: "Libre", ratio: null },
  { id: "4:3", label: "4:3", ratio: 4 / 3 },
  { id: "3:4", label: "3:4", ratio: 3 / 4 },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
];

const FULL_CROP: CropBox = { x: 0, y: 0, w: 1, h: 1 };
const MIN_CROP = 0.08;
const MAX_PREVIEW_DIM = 1200;
const MAX_OUTPUT_DIM = 2048;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function fitAspectCrop(rotW: number, rotH: number, ratio: number | null): CropBox {
  if (!ratio || rotW <= 0 || rotH <= 0) return FULL_CROP;
  const imgRatio = rotW / rotH;
  if (imgRatio > ratio) {
    const w = (rotH * ratio) / rotW;
    return { x: (1 - w) / 2, y: 0, w, h: 1 };
  }
  const h = rotW / (ratio * rotH);
  return { x: 0, y: (1 - h) / 2, w: 1, h };
}

function drawRotatedToCanvas(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  rotation: number,
  targetW: number,
  targetH: number,
) {
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.save();
  ctx.translate(targetW / 2, targetH / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  const drawW = rotation === 90 || rotation === 270 ? targetH : targetW;
  const drawH = rotation === 90 || rotation === 270 ? targetW : targetH;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

export function ImageEditorModal({
  source,
  title,
  confirmLabel = "Aplicar",
  onCancel,
  onApply,
}: {
  source: ImageEditorSource;
  title: string;
  confirmLabel?: string;
  onCancel: () => void;
  onApply: (result: ImageEditorResult) => Promise<void> | void;
}) {
  const headingId = useId();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    stageW: number;
    stageH: number;
    startCrop: CropBox;
  } | null>(null);

  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [aspect, setAspect] = useState<AspectPreset>("free");
  const [crop, setCrop] = useState<CropBox>(FULL_CROP);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [saving, onCancel]);

  useEffect(() => {
    let active = true;
    const objectUrl =
      source.kind === "file" ? URL.createObjectURL(source.file) : null;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      setImgEl(img);
      setLoadError(null);
    };
    img.onerror = () => {
      if (!active) return;
      setLoadError("No se pudo cargar la imagen para editar.");
    };
    img.src = objectUrl ?? (source.kind === "url" ? source.url : "");

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source]);

  const natW = imgEl?.naturalWidth ?? 0;
  const natH = imgEl?.naturalHeight ?? 0;
  const rotW = rotation === 90 || rotation === 270 ? natH : natW;
  const rotH = rotation === 90 || rotation === 270 ? natW : natH;
  const activeRatio =
    ASPECT_OPTIONS.find((opt) => opt.id === aspect)?.ratio ?? null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!imgEl || !canvas || rotW <= 0 || rotH <= 0) return;
    const largest = Math.max(rotW, rotH);
    const scale = largest > MAX_PREVIEW_DIM ? MAX_PREVIEW_DIM / largest : 1;
    drawRotatedToCanvas(
      imgEl,
      canvas,
      rotation,
      Math.max(1, Math.round(rotW * scale)),
      Math.max(1, Math.round(rotH * scale)),
    );
  }, [imgEl, rotation, rotW, rotH]);

  const handleRotate = (delta: number) => {
    const nextRot = (rotation + delta + 360) % 360;
    const nextW = nextRot === 90 || nextRot === 270 ? natH : natW;
    const nextH = nextRot === 90 || nextRot === 270 ? natW : natH;
    setRotation(nextRot);
    setCrop(fitAspectCrop(nextW, nextH, activeRatio));
  };

  const handleAspectSelect = (preset: AspectPreset) => {
    setAspect(preset);
    const ratio =
      ASPECT_OPTIONS.find((opt) => opt.id === preset)?.ratio ?? null;
    setCrop(fitAspectCrop(rotW, rotH, ratio));
  };

  const handleReset = () => {
    setRotation(0);
    setAspect("free");
    setCrop(FULL_CROP);
  };

  const beginDrag = (e: React.PointerEvent, mode: DragMode) => {
    e.preventDefault();
    e.stopPropagation();
    const stage = stageRef.current;
    if (!stage || saving) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      stageW: rect.width,
      stageH: rect.height,
      startCrop: crop,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startX) / drag.stageW;
    const dy = (e.clientY - drag.startY) / drag.stageH;
    const s = drag.startCrop;

    if (drag.mode === "move") {
      setCrop({
        x: clamp(s.x + dx, 0, 1 - s.w),
        y: clamp(s.y + dy, 0, 1 - s.h),
        w: s.w,
        h: s.h,
      });
      return;
    }

    const anchorX =
      drag.mode === "nw" || drag.mode === "sw" ? s.x + s.w : s.x;
    const anchorY =
      drag.mode === "nw" || drag.mode === "ne" ? s.y + s.h : s.y;
    const movingLeft = drag.mode === "nw" || drag.mode === "sw";
    const movingTop = drag.mode === "nw" || drag.mode === "ne";

    const maxW = movingLeft ? anchorX : 1 - anchorX;
    const maxH = movingTop ? anchorY : 1 - anchorY;

    const rawW = movingLeft ? s.w - dx : s.w + dx;
    const rawH = movingTop ? s.h - dy : s.h + dy;

    let nextW = clamp(rawW, MIN_CROP, maxW);
    let nextH = clamp(rawH, MIN_CROP, maxH);

    if (activeRatio && rotW > 0 && rotH > 0) {
      nextH = (nextW * rotW) / (activeRatio * rotH);
      if (nextH > maxH) {
        nextH = maxH;
        nextW = (nextH * rotH * activeRatio) / rotW;
      }
      if (nextH < MIN_CROP) {
        nextH = Math.min(MIN_CROP, maxH);
        nextW = (nextH * rotH * activeRatio) / rotW;
      }
      nextW = clamp(nextW, 0.01, maxW);
      nextH = clamp((nextW * rotW) / (activeRatio * rotH), 0.01, maxH);
    }

    setCrop({
      x: movingLeft ? anchorX - nextW : anchorX,
      y: movingTop ? anchorY - nextH : anchorY,
      w: nextW,
      h: nextH,
    });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const cropPixelW = Math.max(1, Math.round(crop.w * rotW));
  const cropPixelH = Math.max(1, Math.round(crop.h * rotH));
  const outScale =
    Math.max(cropPixelW, cropPixelH) > MAX_OUTPUT_DIM
      ? MAX_OUTPUT_DIM / Math.max(cropPixelW, cropPixelH)
      : 1;
  const outW = Math.max(1, Math.round(cropPixelW * outScale));
  const outH = Math.max(1, Math.round(cropPixelH * outScale));

  const handleConfirm = async () => {
    if (!imgEl || rotW <= 0 || rotH <= 0) return;
    setSaveError(null);
    setSaving(true);
    try {
      const rotCanvas = document.createElement("canvas");
      drawRotatedToCanvas(imgEl, rotCanvas, rotation, rotW, rotH);

      const sx = clamp(Math.round(crop.x * rotW), 0, rotW - 1);
      const sy = clamp(Math.round(crop.y * rotH), 0, rotH - 1);
      const sw = clamp(Math.round(crop.w * rotW), 1, rotW - sx);
      const sh = clamp(Math.round(crop.h * rotH), 1, rotH - sy);

      const outCanvas = document.createElement("canvas");
      outCanvas.width = outW;
      outCanvas.height = outH;
      const outCtx = outCanvas.getContext("2d");
      if (!outCtx) {
        throw new Error("No se pudo inicializar el lienzo de exportación.");
      }
      outCtx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, outW, outH);

      const exported = await exportCanvasToWebP(outCanvas, 0.85);
      const rawName =
        source.kind === "file" ? source.file.name : source.fileName;
      const baseName = rawName.replace(/\.[^.]+$/, "") || "imagen";

      await onApply({
        ...exported,
        fileName: `${baseName}.${exported.ext}`,
      });
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "No se pudo procesar la imagen.",
      );
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={() => {
        if (!saving) onCancel();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-carbon/85 p-2 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden border border-slate-gray/30 bg-white"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-gray/20 px-4 py-3 sm:px-6">
          <div>
            <p className="font-display text-[11px] uppercase tracking-[0.25em] text-gold">
              Editor de imagen
            </p>
            <h2
              id={headingId}
              className="font-display text-lg uppercase tracking-wide text-deep sm:text-xl"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            aria-label="Cerrar editor"
            className="px-2 py-1 text-sm text-slate-blue hover:text-gold disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-gray/15 bg-paper px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={!imgEl || saving}
              onClick={() => handleRotate(-90)}
              className="border border-slate-gray/35 bg-white px-2.5 py-1 text-xs text-deep transition-colors hover:border-gold disabled:opacity-50"
            >
              ↺ -90°
            </button>
            <button
              type="button"
              disabled={!imgEl || saving}
              onClick={() => handleRotate(90)}
              className="border border-slate-gray/35 bg-white px-2.5 py-1 text-xs text-deep transition-colors hover:border-gold disabled:opacity-50"
            >
              ↻ +90°
            </button>
            <button
              type="button"
              disabled={!imgEl || saving}
              onClick={handleReset}
              className="border border-slate-gray/35 bg-white px-2.5 py-1 text-xs text-slate-blue transition-colors hover:border-deep hover:text-deep disabled:opacity-50"
            >
              Restablecer
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] uppercase tracking-wider text-slate-gray">
              Proporción:
            </span>
            {ASPECT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={!imgEl || saving}
                onClick={() => handleAspectSelect(opt.id)}
                className={`border px-2 py-1 text-xs transition-colors ${
                  aspect === opt.id
                    ? "border-deep bg-deep text-white"
                    : "border-slate-gray/35 bg-white text-slate-blue hover:border-gold"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-carbon/95 p-4 sm:p-6">
          {loadError ? (
            <p role="alert" className="text-sm text-red-300">
              {loadError}
            </p>
          ) : !imgEl ? (
            <p className="text-sm text-white/75">Cargando imagen...</p>
          ) : (
            <div
              ref={stageRef}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className="relative inline-block overflow-hidden select-none touch-none"
            >
              <canvas
                ref={canvasRef}
                className="block h-auto max-h-[52vh] w-auto max-w-full"
              />

              <div
                onPointerDown={(e) => beginDrag(e, "move")}
                style={{
                  left: `${crop.x * 100}%`,
                  top: `${crop.y * 100}%`,
                  width: `${crop.w * 100}%`,
                  height: `${crop.h * 100}%`,
                }}
                className="absolute cursor-move border-2 border-gold shadow-[0_0_0_9999px_rgba(0,0,0,0.62)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
                >
                  <div className="border-b border-r border-white/25" />
                  <div className="border-b border-r border-white/25" />
                  <div className="border-b border-white/25" />
                  <div className="border-b border-r border-white/25" />
                  <div className="border-b border-r border-white/25" />
                  <div className="border-b border-white/25" />
                  <div className="border-r border-white/25" />
                  <div className="border-r border-white/25" />
                  <div />
                </div>

                <button
                  type="button"
                  aria-label="Ajustar esquina superior izquierda"
                  onPointerDown={(e) => beginDrag(e, "nw")}
                  className="absolute -left-2 -top-2 h-5 w-5 cursor-nwse-resize border-2 border-carbon bg-gold"
                />
                <button
                  type="button"
                  aria-label="Ajustar esquina superior derecha"
                  onPointerDown={(e) => beginDrag(e, "ne")}
                  className="absolute -right-2 -top-2 h-5 w-5 cursor-nesw-resize border-2 border-carbon bg-gold"
                />
                <button
                  type="button"
                  aria-label="Ajustar esquina inferior izquierda"
                  onPointerDown={(e) => beginDrag(e, "sw")}
                  className="absolute -bottom-2 -left-2 h-5 w-5 cursor-nesw-resize border-2 border-carbon bg-gold"
                />
                <button
                  type="button"
                  aria-label="Ajustar esquina inferior derecha"
                  onPointerDown={(e) => beginDrag(e, "se")}
                  className="absolute -bottom-2 -right-2 h-5 w-5 cursor-nwse-resize border-2 border-carbon bg-gold"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-gray/20 px-4 py-3 sm:px-6">
          <div className="text-xs text-slate-gray">
            {imgEl && (
              <span>
                Salida: <strong className="text-deep">{outW} × {outH} px</strong>
              </span>
            )}
            {saveError && (
              <span role="alert" className="ml-3 text-red-700">
                {saveError}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={onCancel}
              className="border border-slate-gray/40 px-4 py-2 font-display text-xs uppercase tracking-widest text-slate-blue hover:border-deep hover:text-deep disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!imgEl || saving}
              onClick={handleConfirm}
              className="bg-deep px-5 py-2 font-display text-xs uppercase tracking-widest text-white transition-colors hover:bg-gold hover:text-carbon disabled:opacity-50"
            >
              {saving ? "Procesando..." : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
