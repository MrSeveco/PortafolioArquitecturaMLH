import Image from "next/image";

export const revalidate = 300;

export default function Home() {
  return (
    <section className="relative flex flex-1 items-center overflow-hidden bg-deep text-white">
      <Image
        src="/brand/hero.jpg"
        alt=""
        aria-hidden="true"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-carbon/85 via-deep/65 to-deep/35"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-deep/75 via-transparent to-deep/30"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl content-center gap-6 px-4 py-16 sm:gap-8 sm:px-6 sm:py-20 md:py-24">
        <p className="font-display text-xs uppercase tracking-[0.35em] text-gold sm:text-sm">
          Arquitectura
        </p>
        <h1 className="max-w-4xl font-display text-4xl uppercase leading-[1.08] tracking-wide sm:text-6xl md:text-7xl lg:text-8xl">
          Mateo
          <br />
          Londoño Herrera
        </h1>
        <span aria-hidden className="h-px w-20 bg-gold sm:w-24" />
        <p className="max-w-xl text-base text-white/80 sm:text-lg">
          Bienvenido a mi portafolio profesional de arquitectura.
        </p>
      </div>
    </section>
  );
}
