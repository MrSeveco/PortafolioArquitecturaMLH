import Image from "next/image";
import { sections, type SiteSection } from "@/content/sections";

function EmptyState({ folder }: { folder: string }) {
  return (
    <div className="border border-dashed border-slate-gray/60 px-8 py-20 text-center">
      <span aria-hidden className="mx-auto mb-6 block h-px w-12 bg-gold" />
      <p className="text-2xl tracking-wide text-deep">Próximamente</p>
      <p className="mx-auto mt-3 max-w-md text-slate-blue">Contenido en preparación.</p>
      {process.env.NODE_ENV === "development" && (
        <p className="mx-auto mt-4 text-xs text-slate-gray">
          (Solo desarrollo) Agrega imágenes en <code>public/images/{folder}</code> y regístralas en <code>src/content/sections.ts</code>.
        </p>
      )}
    </div>
  );
}

function ImageGrid({ section }: { section: SiteSection }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {section.images.map((img) => (
        <li key={img.file}>
          <figure>
            <Image
              src={`/images/${section.folder}/${img.file}`}
              alt={img.alt}
              width={img.width ?? 1200}
              height={img.height ?? 800}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="h-auto w-full bg-slate-gray/10"
            />
            {img.caption && <figcaption className="mt-2 text-sm text-slate-blue">{img.caption}</figcaption>}
          </figure>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-slate-gray/20 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-1 px-6 py-3">
          <a href="#inicio" aria-label="Mateo Londoño Herrera, inicio">
            <Image src="/brand/Logo.png" alt="Logotipo MLH" width={431} height={503} className="h-12 w-auto md:h-14" priority />
          </a>
          <nav aria-label="Principal" className="-mx-6 max-w-[100vw] overflow-x-auto px-6 md:mx-0 md:overflow-visible md:px-0">
            <ul className="flex gap-6 whitespace-nowrap text-sm uppercase tracking-widest text-slate-blue md:gap-8">
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="block py-2 transition-colors hover:text-gold">{s.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main>
        <section id="inicio" className="bg-deep text-white">
          <div className="mx-auto grid min-h-[78vh] max-w-6xl content-center gap-8 px-6 py-24">
            <p className="text-sm uppercase tracking-[0.35em] text-gold">Arquitectura</p>
            <h1 className="max-w-4xl text-5xl leading-[1.05] tracking-wide md:text-8xl">
              Mateo<br />Londoño Herrera
            </h1>
            <span aria-hidden className="h-px w-24 bg-gold" />
            <p className="max-w-xl text-lg text-slate-gray">Portafolio profesional de arquitectura.</p>
            <div>
              <a href="#proyectos" className="inline-block border border-gold px-8 py-3 text-sm uppercase tracking-widest text-gold transition-colors hover:bg-gold hover:text-carbon">
                Ver proyectos
              </a>
            </div>
          </div>
        </section>

        {sections.map((s, i) => (
          <div key={s.id} className={i % 2 === 1 ? "bg-white" : ""}>
            <section id={s.id} className="mx-auto max-w-6xl scroll-mt-28 px-6 py-24">
              <p className="mb-3 text-sm uppercase tracking-[0.3em] text-gold">{s.eyebrow}</p>
              <h2 className="mb-12 text-4xl tracking-wide text-deep md:text-5xl">{s.title}</h2>
              {s.images.length > 0 ? <ImageGrid section={s} /> : <EmptyState folder={s.folder} />}
            </section>
          </div>
        ))}
      </main>

      <footer className="bg-deep px-6 py-8 text-center text-sm tracking-widest text-slate-gray">
        © {new Date().getFullYear()} Mateo Londoño Herrera
      </footer>
    </>
  );
}
