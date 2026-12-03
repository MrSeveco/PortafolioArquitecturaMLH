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
