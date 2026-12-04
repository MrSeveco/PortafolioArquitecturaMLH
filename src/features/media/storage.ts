import type { SupabaseClient } from "@supabase/supabase-js";

/** Elimina objetos del bucket privado `media` en lotes seguros (máximo 100 por llamada). */
export async function removeMediaObjects(
  supabase: SupabaseClient,
  paths: (string | null | undefined)[],
): Promise<void> {
  const unique = Array.from(
    new Set(paths.filter((p): p is string => Boolean(p))),
  );
  for (let i = 0; i < unique.length; i += 100) {
    await supabase.storage.from("media").remove(unique.slice(i, i + 100));
  }
}

/** Firma un lote de rutas del bucket privado `media` en una sola llamada por cada 100 archivos. */
export async function createSignedUrlMap(
  supabase: SupabaseClient,
  paths: (string | null | undefined)[],
  expiresInSeconds: number,
): Promise<Map<string, string>> {
  const unique = Array.from(
    new Set(paths.filter((p): p is string => Boolean(p))),
  );
  const result = new Map<string, string>();
  if (unique.length === 0) return result;

  for (let i = 0; i < unique.length; i += 100) {
    const chunk = unique.slice(i, i + 100);
    const { data, error } = await supabase.storage
      .from("media")
      .createSignedUrls(chunk, expiresInSeconds);

    if (error || !data) continue;
    data.forEach((entry, idx) => {
      const key = entry.path ?? chunk[idx];
      if (key && !entry.error && entry.signedUrl) {
        result.set(key, entry.signedUrl);
      }
    });
  }

  return result;
}
