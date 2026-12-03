import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { getSiteUrl } from "@/lib/env";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "Mateo Londoño Herrera — Arquitecto",
  description: "Portafolio profesional de arquitectura de Mateo Londoño Herrera.",
  openGraph: {
    title: "Mateo Londoño Herrera — Arquitecto",
    description: "Portafolio profesional de arquitectura.",
    type: "website",
    locale: "es_CO",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2f3b4b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={inter.variable}>
      <body className="overflow-x-hidden antialiased">{children}</body>
    </html>
  );
}
