"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = {
  href: string;
  label: string;
};

function UserIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

export function Header({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-gray/20 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          aria-label="Mateo Londoño Herrera, inicio"
          onClick={() => setOpen(false)}
          className="shrink-0"
        >
          <Image
            src="/brand/Logo.png"
            alt="Logotipo MLH"
            width={431}
            height={503}
            className="h-11 w-auto sm:h-12 md:h-14"
            priority
          />
        </Link>

        {/* Navegación escritorio */}
        <div className="hidden md:flex md:items-center md:gap-6 lg:gap-8">
          <nav aria-label="Principal">
            <ul className="flex items-center gap-6 font-display text-sm uppercase tracking-widest text-slate-blue lg:gap-8">
              {items.map((item) => {
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`block py-2 transition-colors hover:text-gold ${
                        isActive ? "text-gold" : ""
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <Link
            href="/admin"
            prefetch={false}
            aria-label="Acceso privado"
            title="Acceso"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-slate-blue/70 transition-colors hover:text-gold"
          >
            <UserIcon />
          </Link>
        </div>

        {/* Acciones móvil */}
        <div className="flex items-center gap-1 md:hidden">
          <Link
            href="/admin"
            prefetch={false}
            aria-label="Acceso privado"
            title="Acceso"
            onClick={() => setOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center text-slate-blue/70 transition-colors hover:text-gold"
          >
            <UserIcon />
          </Link>

          <button
            type="button"
            aria-label={open ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center text-deep transition-colors hover:text-gold"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden="true"
            >
              {open ? (
                <>
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </>
              ) : (
                <>
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Menú desplegable móvil */}
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Navegación móvil"
          className="border-t border-slate-gray/20 bg-white md:hidden"
        >
          <ul className="mx-auto flex max-w-6xl flex-col px-4 py-3 font-display text-sm uppercase tracking-widest text-slate-blue sm:px-6">
            {items.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href} className="border-b border-slate-gray/10 last:border-b-0">
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`block py-3.5 transition-colors hover:text-gold ${
                      isActive ? "text-gold" : ""
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
