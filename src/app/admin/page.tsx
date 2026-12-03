import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "@/features/auth/actions";
import { requireAdmin } from "@/features/auth/server";
import { AdminTreeManager } from "@/features/nodes/components/AdminTreeManager";
import { getAdminNodesData } from "@/features/nodes/queries";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await requireAdmin();
  const data = await getAdminNodesData();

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
        <div className="mb-8">
          <p className="font-display text-xs uppercase tracking-[0.3em] text-gold">
            Panel principal
          </p>
          <h1 className="mt-2 font-display text-3xl uppercase tracking-wide text-deep">
            Estructura del portafolio
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-blue">
            Crea subcategorías y proyectos (hasta 4 niveles), ordénalos, edita
            su ficha técnica y controla su publicación. La carga de imágenes y
            PDFs se habilitará en el siguiente paso.
          </p>
        </div>

        {!data.ok ? (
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
        ) : data.roots.length === 0 ? (
          <div className="border border-dashed border-slate-gray/60 bg-white p-8 text-center text-sm text-slate-blue">
            No hay secciones raíz cargadas todavía. Ejecuta{" "}
            <code>supabase/migrations/0002_seed_roots.sql</code>.
          </div>
        ) : (
          <AdminTreeManager
            roots={data.roots}
            allNodes={data.nodes}
            mediaCounts={data.mediaCounts}
          />
        )}
      </main>
    </div>
  );
}
