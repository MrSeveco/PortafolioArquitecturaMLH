import Link from "next/link";
import { getRoots } from "@/features/content/queries";

export const revalidate = 300;

export default async function Home() {
  const roots = await getRoots();

  return (
    <>
      <section className="bg-deep text-white">
        <div className="mx-auto grid min-h-[70vh] max-w-6xl content-center gap-6 px-4 py-16 sm:min-h-[75vh] sm:gap-8 sm:px-6 sm:py-20 md:py-24">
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
            Bienvenido a mi portafolio profesional de arquitectura.
          </p>
        </div>
      </section>

      <section aria-label="Secciones" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-6">
          {roots.map((root, i) => (
            <li key={root.id}>
              <Link
                href={`/${root.slug}`}
                className="group flex h-full min-h-40 flex-col justify-between border border-slate-gray/30 bg-white p-6 transition-colors hover:border-gold"
              >
                <span className="font-display text-sm tracking-[0.3em] text-gold">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="mt-8 flex items-end justify-between gap-4">
                  <span className="font-display text-2xl uppercase tracking-wide text-deep transition-colors group-hover:text-gold sm:text-3xl">
                    {root.title}
                  </span>
                  <span aria-hidden className="text-xl text-gold transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
