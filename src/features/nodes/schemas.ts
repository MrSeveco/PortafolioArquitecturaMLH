import { z } from "zod";

export const nodeStatusSchema = z.enum(["draft", "published", "archived"]);

export const slugSchema = z
  .string()
  .trim()
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    "El slug solo puede contener minúsculas, números y guiones.",
  );

const techSheetArraySchema = z.array(
  z.object({
    key: z.string(),
    value: z.string(),
  }),
);

/**
 * Parsea el JSON serializado de pares clave-valor de la ficha técnica.
 * Descarta filas vacías y devuelve `null` si no queda ninguna entrada.
 */
export function parseTechSheet(
  raw: FormDataEntryValue | null,
): Record<string, string> | null {
  if (typeof raw !== "string" || !raw.trim()) return null;

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }

  const parsed = techSheetArraySchema.safeParse(json);
  if (!parsed.success) return null;

  const entries: Record<string, string> = {};
  for (const row of parsed.data) {
    const k = row.key.trim();
    const v = row.value.trim();
    if (k && v) {
      entries[k] = v;
    }
  }
  return Object.keys(entries).length > 0 ? entries : null;
}

export const createNodeSchema = z.object({
  parentId: z.string().uuid("Nodo padre inválido."),
  title: z
    .string()
    .trim()
    .min(1, "El título es obligatorio.")
    .max(140, "El título no puede superar 140 caracteres."),
  slug: slugSchema,
  description: z
    .string()
    .trim()
    .max(2000, "La descripción no puede superar 2000 caracteres.")
    .optional(),
  status: nodeStatusSchema,
});

export const updateNodeSchema = z.object({
  id: z.string().uuid("Nodo inválido."),
  title: z
    .string()
    .trim()
    .min(1, "El título es obligatorio.")
    .max(140, "El título no puede superar 140 caracteres."),
  slug: slugSchema.optional(),
  parentId: z.string().uuid("Nodo padre inválido.").optional(),
  description: z
    .string()
    .trim()
    .max(2000, "La descripción no puede superar 2000 caracteres.")
    .optional(),
  status: nodeStatusSchema,
});

export const reorderNodeSchema = z.object({
  id: z.string().uuid(),
  direction: z.enum(["up", "down"]),
});

export const statusActionSchema = z.object({
  id: z.string().uuid(),
  status: nodeStatusSchema,
});

export const deleteNodeSchema = z.object({
  id: z.string().uuid(),
});
