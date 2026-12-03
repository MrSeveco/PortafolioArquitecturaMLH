import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administración — Mateo Londoño Herrera",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-paper text-carbon">{children}</div>;
}
