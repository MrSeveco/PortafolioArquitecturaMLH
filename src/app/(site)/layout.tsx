import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";
import { getRoots } from "@/features/content/queries";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const navItems = getRoots().map((n) => ({ href: `/${n.slug}`, label: n.title }));

  return (
    <div className="flex min-h-screen flex-col">
      <Header items={navItems} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
