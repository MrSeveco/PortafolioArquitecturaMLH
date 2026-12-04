"use client";

import {
  ALLOWED_IMAGE_MIMES,
  ALLOWED_PDF_MIME,
  MAX_IMAGE_RAW_BYTES,
  MAX_PDF_BYTES,
} from "./schemas";

const ALLOWED_IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp", "avif"]);

function getExt(name: string): string {
  const parts = name.toLowerCase().split(".");
  return parts.length > 1 ? (parts[parts.length - 1] ?? "") : "";
}

export function validateImageFile(file: File): string | null {
  const ext = getExt(file.name);
  const mimeOk = (ALLOWED_IMAGE_MIMES as readonly string[]).includes(file.type);
  if (!mimeOk || !ALLOWED_IMAGE_EXTS.has(ext)) {
    return `Formato no admitido (${file.name}). Usa JPG, PNG, WebP o AVIF.`;
  }
  if (file.size <= 0) {
    return `El archivo ${file.name} está vacío.`;
  }
  if (file.size > MAX_IMAGE_RAW_BYTES) {
    return `La imagen ${file.name} supera el límite de 20 MB.`;
  }
  return null;
}

export function validatePdfFile(file: File): string | null {
  const ext = getExt(file.name);
  if (file.type !== ALLOWED_PDF_MIME || ext !== "pdf") {
    return `Formato no admitido (${file.name}). Debe ser un PDF.`;
  }
  if (file.size <= 0) {
    return `El PDF ${file.name} está vacío.`;
  }
  if (file.size > MAX_PDF_BYTES) {
    return `El PDF ${file.name} supera el límite de 25 MB.`;
  }
  return null;
}

async function decodeImage(
  file: File,
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; dispose: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        dispose: () => bitmap.close(),
      };
    } catch {
      // Fallback a HTMLImageElement si createImageBitmap falla con algún archivo.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No se pudo leer la imagen."));
      el.src = url;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      dispose: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

export async function exportCanvasToWebP(
  canvas: HTMLCanvasElement,
  quality = 0.85,
): Promise<{ blob: Blob; ext: "webp" | "jpg"; contentType: "image/webp" | "image/jpeg" }> {
  const webpBlob = await canvasToBlob(canvas, "image/webp", quality);
  if (webpBlob && webpBlob.type === "image/webp") {
    return { blob: webpBlob, ext: "webp", contentType: "image/webp" };
  }

  const jpgBlob = await canvasToBlob(canvas, "image/jpeg", quality);
  if (!jpgBlob) {
    throw new Error("No se pudo comprimir la imagen.");
  }
  return { blob: jpgBlob, ext: "jpg", contentType: "image/jpeg" };
}

export async function optimizeImageToWebP(
  file: File,
  maxDimension = 2048,
  quality = 0.85,
): Promise<{ blob: Blob; ext: "webp" | "jpg"; contentType: "image/webp" | "image/jpeg" }> {
  const decoded = await decodeImage(file);
  try {
    const { width, height } = decoded;
    const largest = Math.max(width, height);
    const scale = largest > maxDimension ? maxDimension / largest : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("No se pudo inicializar el lienzo de optimización.");
    }

    decoded.draw(ctx, targetW, targetH);
    return await exportCanvasToWebP(canvas, quality);
  } finally {
    decoded.dispose();
  }
}
