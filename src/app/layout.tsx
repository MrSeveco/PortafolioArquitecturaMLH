import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mateo Londoño Herrera — Arquitecto",
  description: "Portafolio profesional de arquitectura de Mateo Londoño Herrera.",
  openGraph: {
    title: "Mateo Londoño Herrera — Arquitecto",
    description: "Portafolio profesional de arquitectura.",
    type: "website",
    locale: "es_CO",
  },
};

export const viewport: Viewport = { themeColor: "#2f3b4b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
