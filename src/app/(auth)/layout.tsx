import { AvisoPrueba } from "@/components/aviso-prueba";
import { Logo } from "@/components/logo";

const PUNTOS = [
  "Agenda por día, semana, mes y año",
  "Fichas, controles y resultados con gráfico",
  "Recetas y órdenes de exámenes en PDF",
  "Recordatorios por correo y horas pedidas por tus pacientes",
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-10 pt-[env(safe-area-inset-top)]">
        <AvisoPrueba />
      </div>
      <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10 pt-[max(3.5rem,calc(env(safe-area-inset-top)+2rem))] lg:grid lg:grid-cols-2 lg:items-stretch lg:p-0">
        {/* Computador: panel de presentación a la izquierda (colores fijos, igual en tema claro y oscuro). */}
        <section
          aria-label="Agenda Med"
          className="relative hidden overflow-hidden bg-linear-to-br from-[#17737a] to-[#0f4c52] px-12 pb-12 pt-20 text-white lg:flex lg:flex-col xl:px-16"
        >
          <div aria-hidden="true" className="absolute -right-24 -top-24 size-80 rounded-full bg-white/5" />
          <div aria-hidden="true" className="absolute -bottom-32 -left-16 size-96 rounded-full bg-white/5" />
          <div className="relative flex items-center gap-3">
            <Logo className="size-11 rounded-xl ring-1 ring-white/20" />
            <h1 className="text-xl font-bold tracking-tight">Agenda Med</h1>
          </div>
          <div className="relative my-auto max-w-md py-10">
            <h2 className="text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
              Tu consulta ordenada, en el celular y en el computador.
            </h2>
            <ul className="mt-8 space-y-3.5">
              {PUNTOS.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[15px] text-white/90">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="size-3" aria-hidden="true">
                      <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <p className="relative text-sm text-white/70">Versión de prueba · Hecho para consultas en Chile</p>
        </section>

        <div className="flex w-full flex-col items-center lg:justify-center lg:px-8 lg:pb-12 lg:pt-20">
          <div className="mb-6 flex flex-col items-center gap-3 text-center lg:hidden">
            <Logo className="size-16 drop-shadow-sm" />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Agenda Med</h1>
              <p className="text-sm text-slate-500">Pacientes, controles y recetas en un solo lugar</p>
            </div>
          </div>
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-superficie p-5 shadow-sm sm:p-6 lg:max-w-md lg:p-8">
            {children}
          </div>
          <nav aria-label="Información" className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <a href="/precios" className="hover:text-marca-700 hover:underline">
              Planes y precios
            </a>
            <a href="/terminos" className="hover:text-marca-700 hover:underline">
              Términos de uso
            </a>
            <a href="/privacidad" className="hover:text-marca-700 hover:underline">
              Política de privacidad
            </a>
          </nav>
        </div>
      </main>
    </>
  );
}
