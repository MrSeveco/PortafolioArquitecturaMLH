import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/LoginForm";
import { getAdminSession } from "@/features/auth/server";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session.user) {
    redirect("/admin");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="border border-slate-gray/25 bg-white p-6 sm:p-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image
            src="/brand/Logo.png"
            alt="Logotipo MLH"
            width={431}
            height={503}
            className="mb-5 h-16 w-auto"
            priority
          />
          <p className="font-display text-xs uppercase tracking-[0.3em] text-gold">
            Acceso privado
          </p>
          <h1 className="mt-2 font-display text-2xl uppercase tracking-wide text-deep">
            Panel de administración
          </h1>
        </div>

        {!session.configured && (
          <div
            role="status"
            className="mb-6 border border-gold/60 bg-paper px-4 py-3 text-xs leading-relaxed text-slate-blue"
          >
            Configura{" "}
            <code className="text-deep">NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
            <code className="text-deep">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> en{" "}
            <code className="text-deep">.env.local</code> (o en Vercel) y sigue{" "}
            <code className="text-deep">docs/SUPABASE_SETUP.md</code> para
            habilitar el acceso.
          </div>
        )}

        <LoginForm disabled={!session.configured} />
      </div>

      <p className="mt-6 text-center text-xs uppercase tracking-widest text-slate-blue">
        <Link href="/" className="transition-colors hover:text-gold">
          ← Volver al portafolio
        </Link>
      </p>
    </main>
  );
}
