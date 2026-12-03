import { Header } from "@/components/Header";
import { SectionDocuments } from "@/components/SectionDocuments";
import { SectionGallery } from "@/components/SectionGallery";
import { sections } from "@/content/sections";

function EmptyState({ folder }: { folder: string }) {
  return (
    <div className="border border-dashed border-slate-gray/60 px-6 py-16 text-center sm:px-8 sm:py-20">
      <span aria-hidden className="mx-auto mb-6 block h-px w-12 bg-gold" />
      <p className="text-xl tracking-wide text-deep sm:text-2xl">Próximamente</p>
      <p className="mx-auto mt-3 max-w-md text-sm text-slate-blue sm:text-base">
        Contenido en preparación.
      </p>
      {process.env.NODE_ENV === "development" && (
        <p className="mx-auto mt-4 text-xs text-slate-gray">
          (Solo desarrollo) Agrega imágenes en <code>public/images/{folder}</code> y regístralas en <code>src/content/sections.ts</code>.
        </p>
      )}
    </div>
  );
}

export default function Home() {
  const navItems = sections.map((s) => ({ id: s.id, label: s.label }));

  return (
    <>
      <Header items={navItems} />

      <main>
        <section id="inicio" className="bg-deep text-white">
          <div className="mx-auto grid min-h-[70vh] max-w-6xl content-center gap-6 px-4 py-16 sm:min-h-[75vh] sm:gap-8 sm:px-6 sm:py-20 md:min-h-[78vh] md:py-24">
            <p className="font-display text-xs uppercase tracking-[0.35em] text-gold sm:text-sm">
              Arquitectura
            </p>
            <h1 className="max-w-4xl font-display text-4xl uppercase leading-[1.08] tracking-wide sm:text-6xl md:text-7xl lg:text-8xl">
              Mateo
              <br />
              Londoño Herrera
            </h1>
            <span aria-hidden className="h-px w-20 bg-gold sm:w-24" />
            <p className="max-w-xl text-base text-slate-gray sm:text-lg">
              Portafolio profesional de arquitectura.
            </p>
            <div>
              <a
                href="#proyectos"
                className="inline-block border border-gold px-6 py-3 font-display text-xs uppercase tracking-widest text-gold transition-colors hover:bg-gold hover:text-carbon sm:px-8 sm:text-sm"
              >
                Ver proyectos
              </a>
            </div>
          </div>
        </section>

        {sections.map((s, i) => (
          <div key={s.id} className={i % 2 === 1 ? "bg-white" : ""}>
            <section
              id={s.id}
              className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 md:scroll-mt-24 md:py-24"
            >
              <p className="mb-2 font-display text-xs uppercase tracking-[0.3em] text-gold sm:mb-3 sm:text-sm">
                {s.eyebrow}
              </p>
              <h2 className="mb-8 break-words font-display text-2xl uppercase tracking-wide text-deep sm:mb-12 sm:text-4xl md:text-5xl">
                {s.title}
              </h2>
              {s.images.length > 0 || (s.documents && s.documents.length > 0) ? (
                <div className="space-y-12">
                  {s.documents && s.documents.length > 0 && (
                    <SectionDocuments section={s} />
                  )}
                  {s.images.length > 0 && <SectionGallery section={s} />}
                </div>
              ) : (
                <EmptyState folder={s.folder} />
              )}
            </section>
          </div>
        ))}
      </main>

      <footer className="bg-deep px-4 py-8 text-center text-xs tracking-widest text-slate-gray sm:px-6 sm:text-sm">
        © {new Date().getFullYear()} Mateo Londoño Herrera
      </footer>
    </>
  );
}
