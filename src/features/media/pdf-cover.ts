"use client";

import { exportCanvasToWebP } from "./image-optimizer";

let workerConfigured = false;

/**
 * Renderiza la primera página de un archivo PDF en el navegador con fondo blanco
 * y la exporta como imagen WebP optimizada para usarla como portada.
 */
export async function renderPdfFirstPageToFile(
  pdfFile: File,
  maxDimension = 1600,
): Promise<File> {
  const pdfjs = await import("pdfjs-dist");

  if (!workerConfigured) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
    workerConfigured = true;
  }

  const data = new Uint8Array(await pdfFile.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });

  try {
    const doc = await loadingTask.promise;
    const page = await doc.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    const maxSide = Math.max(baseViewport.width, baseViewport.height, 1);
    const scale = Math.min(2, maxDimension / maxSide);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("No se pudo inicializar el lienzo para la portada del PDF.");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvas,
      viewport,
      background: "#ffffff",
    }).promise;

    const exported = await exportCanvasToWebP(canvas, 0.85);
    const baseName = pdfFile.name.replace(/\.[^.]+$/, "") || "documento";

    return new File([exported.blob], `${baseName}-portada.${exported.ext}`, {
      type: exported.contentType,
    });
  } finally {
    await loadingTask.destroy();
  }
}
