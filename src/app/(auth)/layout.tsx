import { AvisoPrueba } from "@/components/aviso-prueba";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
    <div className="fixed inset-x-0 top-0 z-10 pt-[env(safe-area-inset-top)]">
      <AvisoPrueba />
    </div>
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10 pt-[max(3.5rem,calc(env(safe-area-inset-top)+2rem))]">
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <Logo className="size-16 drop-shadow-sm" />
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Agenda Med</h1>
          <p className="text-sm text-slate-500">Pacientes, controles y recetas en un solo lugar</p>
        </div>
      </div>
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-superficie p-5 shadow-sm sm:p-6">
        {children}
      </div>
    </main>
    </>
  );
}
