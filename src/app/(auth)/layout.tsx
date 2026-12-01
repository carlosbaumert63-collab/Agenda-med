import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <Logo className="size-16 drop-shadow-sm" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Agenda Med</h1>
          <p className="text-sm text-slate-500">Pacientes, controles y recetas en un solo lugar</p>
        </div>
      </div>
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-superficie p-5 shadow-sm sm:p-6">
        {children}
      </div>
    </main>
  );
}
