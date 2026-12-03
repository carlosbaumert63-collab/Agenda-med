import Link from "next/link";
import { AvisoPrueba } from "@/components/aviso-prueba";
import { Logo } from "@/components/logo";

export default function LegalLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh pt-[env(safe-area-inset-top)]">
      <AvisoPrueba />
      <header className="border-b border-slate-200 bg-superficie">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo className="size-8" />
            <span className="font-bold tracking-tight text-slate-900">Agenda Med</span>
          </Link>
          <nav aria-label="Documentos" className="ml-auto flex gap-1 text-sm font-semibold">
            <Link href="/terminos" className="rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100">
              Términos
            </Link>
            <Link href="/privacidad" className="rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100">
              Privacidad
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 md:py-12">{children}</main>
    </div>
  );
}
