import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "./actions";

export function AdminHeader({ email }: { email?: string | null }) {
  return (
    <header className="border-b border-slate-gray/20 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/admin" className="flex items-center gap-3">
          <Image
            src="/brand/Logo.png"
            alt="Logotipo MLH"
            width={431}
            height={503}
            className="h-10 w-auto"
            priority
          />
          <div>
            <p className="font-display text-xs uppercase tracking-[0.25em] text-gold">
              Administración
            </p>
            {email && <p className="text-xs text-slate-blue">{email}</p>}
          </div>
        </Link>

        <div className="flex items-center gap-4 text-xs uppercase tracking-widest">
          <Link
            href="/"
            className="text-slate-blue transition-colors hover:text-gold"
          >
            Ver sitio
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="border border-slate-gray/40 px-4 py-2 font-display text-deep transition-colors hover:border-gold hover:text-gold"
            >
              Cerrar sesión
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
