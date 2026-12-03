"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import type { SiteSection } from "@/content/sections";

export function SectionGallery({ section }: { section: SiteSection }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const total = section.images.length;

  const close = useCallback(() => setActiveIndex(null), []);
  const prev = useCallback(
    () => setActiveIndex((i) => (i === null ? null : (i - 1 + total) % total)),
    [total],
  );
  const next = useCallback(
    () => setActiveIndex((i) => (i === null ? null : (i + 1) % total)),
    [total],
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, close, prev, next]);

  const aspectClass =
    section.aspect === "portrait" ? "aspect-[3/4]" : "aspect-[4/3]";

  const activeImage = activeIndex !== null ? section.images[activeIndex] : undefined;

  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        {section.images.map((img, idx) => (
          <li key={img.file}>
            <figure className="group">
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Ampliar ${img.alt}`}
                className={`relative block w-full overflow-hidden bg-slate-gray/10 ${aspectClass}`}
              >
                <Image
                  src={`/images/${section.folder}/${img.file}`}
                  alt={img.alt}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </button>
              {img.caption && (
                <figcaption className="mt-2 text-sm text-slate-blue">
                  {img.caption}
                </figcaption>
              )}
            </figure>
          </li>
        ))}
      </ul>

      {activeImage && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeImage.alt}
          onClick={close}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-carbon/95 p-4 sm:p-8"
        >
          <div className="mb-3 flex w-full max-w-5xl items-center justify-between text-sm text-white/80">
            <span className="font-display uppercase tracking-widest text-gold">
              {section.title} · {activeIndex + 1} / {total}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar vista ampliada"
              className="px-3 py-1.5 text-sm uppercase tracking-widest text-white transition-colors hover:text-gold"
            >
              Cerrar ✕
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[80vh] w-full max-w-5xl flex-1 items-center justify-center"
          >
            <div className="relative h-[72vh] w-full">
              <Image
                src={`/images/${section.folder}/${activeImage.file}`}
                alt={activeImage.alt}
                fill
                sizes="100vw"
                className="object-contain"
                priority
              />
            </div>

            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Imagen anterior"
                  className="absolute left-0 top-1/2 -translate-y-1/2 bg-deep/80 px-3 py-3 text-white transition-colors hover:bg-gold hover:text-carbon sm:px-4"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Imagen siguiente"
                  className="absolute right-0 top-1/2 -translate-y-1/2 bg-deep/80 px-3 py-3 text-white transition-colors hover:bg-gold hover:text-carbon sm:px-4"
                >
                  →
                </button>
              </>
            )}
          </div>

          {activeImage.caption && (
            <p className="mt-3 max-w-2xl text-center text-sm text-white/80">
              {activeImage.caption}
            </p>
          )}
        </div>
      )}
    </>
  );
}
