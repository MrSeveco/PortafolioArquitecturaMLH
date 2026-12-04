import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";
import { getRoots } from "@/features/content/queries";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const roots = await getRoots();
  const navItems = roots.map((n) => ({ href: `/${n.slug}`, label: n.title }));

  return (
    <div className="flex min-h-screen flex-col">
      <Header items={navItems} />
      <main className="flex flex-1 flex-col">{children}</main>
      <SiteFooter />
    </div>
  );
}
