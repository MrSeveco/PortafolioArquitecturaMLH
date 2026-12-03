import Image from "next/image";
import type { SiteSection } from "@/content/sections";

export function SectionDocuments({ section }: { section: SiteSection }) {
  const docs = section.documents ?? [];
  if (docs.length === 0) return null;

  return (
    <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {docs.map((doc) => (
        <li key={doc.pdf}>
          <a
            href={`/docs/${section.folder}/${encodeURIComponent(doc.pdf)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${doc.title} (abre PDF en una pestaña nueva)`}
            className="group block border border-slate-gray/20 bg-white transition-colors hover:border-gold"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-gray/10">
              <Image
                src={`/images/${section.folder}/${doc.cover}`}
                alt={doc.alt ?? `Portada de ${doc.title}`}
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="truncate font-display text-sm uppercase tracking-wider text-deep transition-colors group-hover:text-gold">
                {doc.title}
              </span>
              <span
                aria-hidden="true"
                className="shrink-0 text-xs uppercase tracking-widest text-gold"
              >
                PDF ↗
              </span>
            </div>
          </a>
        </li>
      ))}
    </ul>
  );
}
