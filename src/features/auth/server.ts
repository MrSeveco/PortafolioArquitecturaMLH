import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server";

export type AdminSession =
  | { configured: false; user: null }
  | { configured: true; user: User | null };

/**
 * Comprueba en el servidor si hay un usuario autenticado y si pertenece a `admin_users`.
 * Usa `getUser()` (verifica el token contra Supabase Auth, nunca `getSession()`).
 */
export async function getAdminSession(): Promise<AdminSession> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { configured: false, user: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { configured: true, user: null };
  }

  const { data: adminRow, error } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !adminRow) {
    return { configured: true, user: null };
  }

  return { configured: true, user };
}

/** Exige sesión administrativa válida o redirige al login. */
export async function requireAdmin(): Promise<User> {
  const session = await getAdminSession();
  if (!session.user) {
    redirect("/admin/login");
  }
  return session.user;
}
