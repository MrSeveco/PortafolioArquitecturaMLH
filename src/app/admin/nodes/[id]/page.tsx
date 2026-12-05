import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/features/auth/AdminHeader";
import { requireAdmin } from "@/features/auth/server";
import { NodeMediaManager } from "@/features/media/components/NodeMediaManager";
import { getAdminNodeWithMedia } from "@/features/media/queries";

export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  published: "Publicado",
  draft: "Borrador",
  archived: "Archivado",
};

export default async function AdminNodeMediaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAdmin();
  const { id } = await params;

  const data = await getAdminNodeWithMedia(id);
  if (!data) {
    notFound();
  }

  return (
    <div className="min-h-screen">
      <AdminHeader email={user.email} />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-6">
          <Link
            href="/admin"
            className="font-display text-xs uppercase tracking-widest text-slate-blue transition-colors hover:text-gold"
          >
            ← Volver a la estructura
          </Link>
        </div>

        <div className="mb-8 border-b border-slate-gray/20 pb-6">
          <nav
            aria-label="Ruta del nodo"
            className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs uppercase tracking-widest text-slate-gray"
          >
            {data.trail.map((item, idx) => (
              <span key={item.id} className="flex items-center gap-2">
                {idx > 0 && <span aria-hidden>›</span>}
                <span className={idx === data.trail.length - 1 ? "text-gold" : ""}>
                  {item.title}
                </span>
              </span>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl uppercase tracking-wide text-deep">
              {data.node.title}
            </h1>
            <span className="border border-slate-gray/35 bg-white px-2.5 py-0.5 text-xs uppercase tracking-wider text-slate-blue">
              {statusLabel[data.node.status] ?? data.node.status}
            </span>
          </div>

          <p className="mt-2 text-sm text-slate-blue">
            Gestiona imágenes y documentos PDF privados de este nodo.
          </p>
        </div>

        <NodeMediaManager
          node={data.node}
          media={data.media}
          destinations={data.destinations}
        />
      </main>
    </div>
  );
}
