import { z } from "zod";

const supabaseEnvSchema = z.object({
  url: z.string().url(),
  publishableKey: z.string().min(1),
});

export type SupabaseEnv = z.infer<typeof supabaseEnvSchema>;

/**
 * Devuelve la configuración pública de Supabase o `null` si aún no se ha definido.
 * Acepta `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (estándar actual) y mantiene respaldo
 * para la antigua `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
 */
export function getSupabaseEnv(): SupabaseEnv | null {
  const parsed = supabaseEnvSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  return parsed.success ? parsed.data : null;
}
