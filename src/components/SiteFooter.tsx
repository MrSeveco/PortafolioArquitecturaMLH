import { existsSync, openSync, readSync, closeSync } from "node:fs";
import { join } from "node:path";
import Image from "next/image";

const FOOTER_FILE = join(process.cwd(), "public", "brand", "footer.png");

/** Lee ancho y alto de un PNG desde su cabecera (evita dimensiones inventadas). */
function readPngSize(file: string): { width: number; height: number } | null {
  try {
    const fd = openSync(file, "r");
    const buf = Buffer.alloc(24);
    readSync(fd, buf, 0, 24, 0);
    closeSync(fd);
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  } catch {
    return null;
  }
}

/**
 * Pie de página: copyright a la izquierda y logotipo institucional (`public/brand/footer.png`)
 * a la derecha en escritorio (apilados y centrados en móvil).
 */
export function SiteFooter() {
  const size = existsSync(FOOTER_FILE) ? readPngSize(FOOTER_FILE) : null;

  return (
    <footer className="mt-auto border-t border-slate-gray/20 bg-deep">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 py-8 sm:flex-row sm:px-6">
        <p className="text-center text-xs tracking-widest text-slate-gray sm:text-left sm:text-sm">
          © {new Date().getFullYear()} Mateo Londoño Herrera
        </p>

        {size && (
          <Image
            src="/brand/footer.png"
            alt="Universidad Nacional de Colombia"
            width={size.width}
            height={size.height}
            sizes="(max-width: 640px) 120px, 140px"
            className="h-12 w-auto brightness-0 invert opacity-85 sm:h-14"
          />
        )}
      </div>
    </footer>
  );
}
