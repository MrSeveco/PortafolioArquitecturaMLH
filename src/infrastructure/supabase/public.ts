import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";

/**
 * Cliente anónimo sin cookies para lecturas públicas con ISR.
 * Al no depender de `cookies()`, preserva el caché estático y garantiza que
 * las vistas públicas reflejen únicamente el contenido visible por visitantes.
 */
export function createSupabasePublicClient() {
  const env = getSupabaseEnv();
  if (!env) return null;

  return createClient(env.url, env.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
