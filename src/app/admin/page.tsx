import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "@/features/auth/actions";
import { requireAdmin } from "@/features/auth/server";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server";

export const dynamic = "force-dynamic";

type RootNodeRow = {
  id: string;
  slug: string;
  title: string;
  status: string;
  sort_order: number;
};

const statusLabel: Record<string, string> = {
  published: "Publicado",
  draft: "Borrador",
  archived: "Archivado",
};

export default async function AdminDashboardPage() {
  const user = await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const { data: roots, error } = supabase
    ? await supabase
        .from("nodes")
        .select("id, slug, title, status, sort_order")
        .is("parent_id", null)
        .order("sort_order")
    : { data: null, error: null };

  const rootRows = (roots ?? []) as RootNodeRow[];

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-gray/20 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Image
              src="/brand/Logo.png"
              alt="Logotipo MLH"
              width={431}
              height={503}
              className="h-10 w-auto"
              priority
            />
            <div>
              <p className="font-display text-xs uppercase tracking-[0.25em] text-gold">
                Administración
              </p>
              <p className="text-xs text-slate-blue">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs uppercase tracking-widest">
            <Link
              href="/"
              className="text-slate-blue transition-colors hover:text-gold"
            >
              Ver sitio
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="border border-slate-gray/40 px-4 py-2 font-display text-deep transition-colors hover:border-gold hover:text-gold"
              >
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-10">
          <p className="font-display text-xs uppercase tracking-[0.3em] text-gold">
            Panel principal
          </p>
          <h1 className="mt-2 font-display text-3xl uppercase tracking-wide text-deep">
            Secciones del portafolio
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-blue">
            Sesión administrativa activa. La gestión completa de subcategorías,
            imágenes, PDFs y fichas técnicas se habilitará en el siguiente paso.
          </p>
        </div>

        {error ? (
          <div
            role="alert"
            className="border border-gold/60 bg-white p-6 text-sm text-slate-blue"
          >
            <p className="font-display uppercase tracking-wider text-deep">
              Base de datos pendiente de migración
            </p>
            <p className="mt-2">
              No se pudo consultar la tabla <code>nodes</code>. Ejecuta{" "}
              <code>supabase/migrations/0001_schema.sql</code> y{" "}
              <code>supabase/migrations/0002_seed_roots.sql</code> según{" "}
              <code>docs/SUPABASE_SETUP.md</code>.
            </p>
          </div>
        ) : rootRows.length === 0 ? (
          <div className="border border-dashed border-slate-gray/60 bg-white p-8 text-center text-sm text-slate-blue">
            No hay secciones raíz cargadas todavía. Ejecuta{" "}
            <code>supabase/migrations/0002_seed_roots.sql</code>.
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {rootRows.map((node) => (
              <li
                key={node.id}
                className="border border-slate-gray/25 bg-white p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs uppercase tracking-widest text-gold">
                    /{node.slug}
                  </span>
                  <span className="border border-slate-gray/30 px-2 py-0.5 text-[11px] uppercase tracking-wider text-slate-blue">
                    {statusLabel[node.status] ?? node.status}
                  </span>
                </div>
                <h2 className="mt-4 font-display text-lg uppercase tracking-wide text-deep">
                  {node.title}
                </h2>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
