"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import type { MediaItem } from "@/types/content";

type Props = {
  items: MediaItem[];
  /** Texto del visor (p. ej. nombre del nodo). */
  label: string;
  aspect?: "landscape" | "portrait";
};

export function SectionGallery({ items, label, aspect = "landscape" }: Props) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const total = items.length;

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

  const aspectClass = aspect === "portrait" ? "aspect-[3/4]" : "aspect-[4/3]";
  const active = activeIndex !== null ? items[activeIndex] : undefined;

  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        {items.map((img, idx) => (
          <li key={img.id}>
            <figure className="group">
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Ampliar ${img.alt}`}
                className={`relative block w-full overflow-hidden bg-slate-gray/10 ${aspectClass}`}
              >
                <Image
                  src={img.imageSrc}
                  alt={img.alt}
                  fill
                  unoptimized={
                    img.imageSrc.startsWith("/media/") ||
                    img.imageSrc.startsWith("http")
                  }
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </button>
              {img.title && (
                <figcaption className="mt-2 text-sm text-slate-blue">{img.title}</figcaption>
              )}
            </figure>
          </li>
        ))}
      </ul>

      {active && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={active.alt}
          onClick={close}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-carbon/95 p-4 sm:p-8"
        >
          <div className="mb-3 flex w-full max-w-5xl items-center justify-between text-sm text-white/80">
            <span className="font-display uppercase tracking-widest text-gold">
              {label} · {activeIndex + 1} / {total}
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
                src={active.imageSrc}
                alt={active.alt}
                fill
                unoptimized={
                  active.imageSrc.startsWith("/media/") ||
                  active.imageSrc.startsWith("http")
                }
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

          {active.title && (
            <p className="mt-3 max-w-2xl text-center text-sm text-white/80">{active.title}</p>
          )}
        </div>
      )}
    </>
  );
}
