import { AdminHeader } from "@/features/auth/AdminHeader";
import { requireAdmin } from "@/features/auth/server";
import { AdminTreeManager } from "@/features/nodes/components/AdminTreeManager";
import { getAdminNodesData } from "@/features/nodes/queries";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await requireAdmin();
  const data = await getAdminNodesData();

  return (
    <div className="min-h-screen">
      <AdminHeader email={user.email} />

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
            su ficha técnica, gestiona sus archivos privados y controla su
            publicación.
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
