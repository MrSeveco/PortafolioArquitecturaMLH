/**
 * Extrae los primeros 8 caracteres del nombre de archivo (UUID) para versionar
 * URLs de `/media/...` sin exponer la ruta completa de Storage.
 */
export function mediaVersionToken(storagePath: string | null | undefined): string {
  if (!storagePath) return "1";
  const file = storagePath.split("/").pop() ?? "";
  return file.slice(0, 8) || "1";
}
