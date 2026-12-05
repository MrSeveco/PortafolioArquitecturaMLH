import { z } from "zod";

export const MAX_IMAGE_RAW_BYTES = 20 * 1024 * 1024;
export const MAX_PDF_BYTES = 25 * 1024 * 1024;

export const ALLOWED_IMAGE_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const ALLOWED_PDF_MIME = "application/pdf";

const UUID_REGEX = /^[0-9a-f-]{36}$/;

export function isSafeNodePath(
  nodeId: string,
  path: string,
  kind: "image" | "pdf",
  folder?: "covers",
): boolean {
  if (!UUID_REGEX.test(nodeId)) return false;
  const prefix = folder ? `nodes/${nodeId}/${folder}/` : `nodes/${nodeId}/`;
  if (!path.startsWith(prefix)) return false;
  const filePart = path.slice(prefix.length);
  if (kind === "pdf") {
    return /^[0-9a-f-]{36}\.pdf$/.test(filePart);
  }
  return /^[0-9a-f-]{36}\.(webp|jpg|jpeg|png|avif)$/.test(filePart);
}

export const registerMediaSchema = z
  .object({
    nodeId: z.string().uuid("Nodo inválido."),
    kind: z.enum(["image", "pdf"]),
    storagePath: z.string().min(1),
    coverPath: z.string().nullable().optional(),
    title: z.string().trim().max(160, "El título es demasiado largo.").optional(),
    alt: z
      .string()
      .trim()
      .max(300, "El texto alternativo es demasiado largo.")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.kind === "image") {
      if (!isSafeNodePath(data.nodeId, data.storagePath, "image")) {
        ctx.addIssue({
          code: "custom",
          path: ["storagePath"],
          message: "Ruta de imagen inválida.",
        });
      }
      if (data.coverPath) {
        ctx.addIssue({
          code: "custom",
          path: ["coverPath"],
          message: "Una imagen no debe tener portada separada.",
        });
      }
    } else {
      if (!isSafeNodePath(data.nodeId, data.storagePath, "pdf")) {
        ctx.addIssue({
          code: "custom",
          path: ["storagePath"],
          message: "Ruta de PDF inválida.",
        });
      }
      if (
        !data.coverPath ||
        !isSafeNodePath(data.nodeId, data.coverPath, "image", "covers")
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["coverPath"],
          message: "La portada del PDF es obligatoria y debe ser una imagen válida.",
        });
      }
    }
  });

export const updateMediaMetaSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().max(160, "El título es demasiado largo.").optional(),
  alt: z
    .string()
    .trim()
    .max(300, "El texto alternativo es demasiado largo.")
    .optional(),
});

export const reorderMediaSchema = z.object({
  id: z.string().uuid(),
  direction: z.enum(["up", "down"]),
});

export const deleteMediaSchema = z.object({
  id: z.string().uuid(),
});

export const setNodeCoverSchema = z.object({
  nodeId: z.string().uuid(),
  mediaId: z.string().uuid().nullable(),
});

export const mediaRouteParamsSchema = z.object({
  id: z.string().uuid(),
  variant: z.enum(["file", "cover"]),
});

export const replaceMediaFileSchema = z.object({
  id: z.string().uuid(),
  target: z.enum(["file", "cover"]),
  newPath: z.string().min(1),
});

export const moveMediaSchema = z.object({
  mediaIds: z
    .array(z.string().uuid())
    .min(1, "Selecciona al menos un archivo.")
    .max(100, "Puedes mover hasta 100 archivos a la vez."),
  targetNodeId: z.string().uuid("Selecciona un nodo destino válido."),
});
