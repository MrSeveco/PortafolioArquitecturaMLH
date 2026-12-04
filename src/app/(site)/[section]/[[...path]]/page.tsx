import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionDocuments } from "@/components/SectionDocuments";
import { SectionGallery } from "@/components/SectionGallery";
import { listAllPaths, resolveNode } from "@/features/content/queries";
import { findNodeCover } from "@/features/content/source";
import type { ContentNode } from "@/types/content";

type Params = { section: string; path?: string[] };

export const dynamicParams = true;
export const revalidate = 300;

export async function generateStaticParams(): Promise<Params[]> {
  if (process.env.NODE_ENV !== "production") {
    return [];
  }
  const paths = await listAllPaths();
  return paths.map(([section, ...path]) => ({
    section: section as string,
    path,
  }));
}

function segmentsOf({ section, path }: Params): string[] {
  return [section, ...(path ?? [])];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const segments = segmentsOf(await params);
  if (segments[0]?.includes(".")) return {};

  const resolved = await resolveNode(segments, { sign: false });
  if (!resolved) return {};
  const { node } = resolved;
  const title = `${node.title} — Mateo Londoño Herrera`;
  const description =
    node.description ??
    `${node.title} · Portafolio de arquitectura de Mateo Londoño Herrera.`;
  const cover = findNodeCover(node);
  const ogImageUrl = cover ? (cover.stableImageSrc ?? cover.imageSrc) : null;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      locale: "es_CO",
      ...(ogImageUrl && cover
        ? { images: [{ url: ogImageUrl, alt: cover.alt }] }
        : {}),
    },
  };
}

export default async function NodePage({
  params,
}: {
  params: Promise<Params>;
}) {
  const segments = segmentsOf(await params);
  if (segments[0]?.includes(".")) notFound();

  const resolved = await resolveNode(segments);
  if (!resolved) notFound();
  const { node, trail } = resolved;

  const documents = node.media.filter((m) => m.kind === "pdf");
  const images = node.media.filter((m) => m.kind === "image");
  const techEntries = Object.entries(node.techSheet ?? {});
  const isEmpty = node.children.length === 0 && node.media.length === 0;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 md:py-20">
      <nav
        aria-label="Ruta de navegación"
        className="mb-8 text-xs uppercase tracking-widest text-slate-blue sm:text-sm"
      >
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li>
            <Link href="/" className="transition-colors hover:text-gold">
              Inicio
            </Link>
          </li>
          {trail.map((n, i) => (
            <li key={n.id} className="flex items-center gap-2">
              <span aria-hidden className="text-slate-gray">
                ›
              </span>
              {i === trail.length - 1 ? (
                <span aria-current="page" className="text-deep">
                  {n.title}
                </span>
              ) : (
                <Link
                  href={`/${n.path.join("/")}`}
                  className="transition-colors hover:text-gold"
                >
                  {n.title}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <header className="mb-10 sm:mb-12">
        <h1 className="break-words font-display text-3xl uppercase tracking-wide text-deep sm:text-5xl">
          {node.title}
        </h1>
        <span aria-hidden className="mt-5 block h-px w-16 bg-gold" />
        {node.description && (
          <p className="mt-5 max-w-2xl text-base text-slate-blue sm:text-lg">
            {node.description}
          </p>
        )}
        {techEntries.length > 0 && (
          <dl className="mt-6 grid max-w-2xl grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {techEntries.map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="font-display uppercase tracking-widest text-gold">
                  {key}
                </dt>
                <dd className="text-deep">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>

      {node.children.length > 0 && (
        <ul className="mb-12 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {node.children.map((child) => {
            const cover = findNodeCover(child);
            return (
              <li key={child.id}>
                <Link
                  href={`/${child.path.join("/")}`}
                  className="group block border border-slate-gray/20 bg-white transition-colors hover:border-gold"
                >
                  {cover && (
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-gray/10">
                      <Image
                        src={cover.imageSrc}
                        alt={cover.alt}
                        fill
                        unoptimized={
                          cover.imageSrc.startsWith("/media/") ||
                          cover.imageSrc.startsWith("http")
                        }
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                  )}
                  <span className="block px-4 py-3 font-display text-sm uppercase tracking-wider text-deep transition-colors group-hover:text-gold">
                    {child.title}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {documents.length > 0 && (
        <div className="mb-12">
          <SectionDocuments items={documents} />
        </div>
      )}
      {images.length > 0 && (
        <SectionGallery
          items={images}
          label={node.title}
          aspect={node.aspect}
        />
      )}

      {isEmpty && (
        <div className="border border-dashed border-slate-gray/60 px-6 py-16 text-center sm:px-8 sm:py-20">
          <span aria-hidden className="mx-auto mb-6 block h-px w-12 bg-gold" />
          <p className="text-xl tracking-wide text-deep sm:text-2xl">
            Próximamente
          </p>
          <p className="mx-auto mt-3 max-w-md text-sm text-slate-blue sm:text-base">
            Contenido en preparación.
          </p>
        </div>
      )}
    </div>
  );
}
