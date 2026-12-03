import type { Metadata } from "next";
import Link from "next/link";
import { AvisoPrueba } from "@/components/aviso-prueba";
import { Logo } from "@/components/logo";
import { clasesBoton } from "@/components/ui";
import {
  CENTRO_MEDICO,
  CUPOS_FUNDADOR,
  DESCUENTO_FUNDADOR,
  DIAS_PRUEBA,
  EXTRAS,
} from "@/lib/planes";
import { formatearPesos } from "@/lib/portal";
import { SelectorPlanes } from "./selector-planes";

export const metadata: Metadata = {
  title: "Planes y precios",
  description: "Planes de Agenda Med para médicos: agenda, fichas, recetas y recordatorios.",
};

const PREGUNTAS = [
  {
    p: "¿Tengo que poner una tarjeta para probar?",
    r: `No. Creas tu cuenta y la usas ${DIAS_PRUEBA} días gratis, sin tarjeta. Al final eliges si sigues.`,
  },
  {
    p: "¿La secretaria paga aparte?",
    r: "No. Todos los planes incluyen una cuenta para tu secretaria: ve la agenda y los datos de contacto, pero nunca la ficha clínica.",
  },
  {
    p: "¿Puedo cambiar de plan o cancelar?",
    r: "Sí, cuando quieras y sin multa. Si cancelas, descargas todos tus datos en Excel: la información de tus pacientes es tuya.",
  },
  {
    p: "¿Están seguros los datos de mis pacientes?",
    r: "Cada consulta ve solo sus propios datos (lo controla la base de datos), la ficha clínica la ve solo el médico, puedes activar la verificación en dos pasos y la información viaja y se guarda cifrada. Nunca vendemos ni compartimos datos.",
  },
  {
    p: "¿Qué es el precio fundador?",
    r: `Los primeros ${CUPOS_FUNDADOR} médicos pagan un ${Math.round(DESCUENTO_FUNDADOR * 100)}% menos mientras mantengan su suscripción, a cambio de contarnos qué mejorar.`,
  },
  {
    p: "¿Los precios incluyen IVA?",
    r: "Sí. Todos los valores están en pesos chilenos con IVA incluido.",
  },
];

export default function PaginaPrecios() {
  return (
    <div className="min-h-dvh pt-[env(safe-area-inset-top)]">
      <AvisoPrueba />
      <header className="border-b border-slate-200 bg-superficie">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 md:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo className="size-9" />
            <span className="font-bold tracking-tight text-slate-900">Agenda Med</span>
          </Link>
          <nav aria-label="Cuenta" className="ml-auto flex items-center gap-2">
            <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
              Iniciar sesión
            </Link>
            <Link href="/registro?modo=medico" className={`${clasesBoton} hidden px-3 py-2 text-sm sm:inline-flex`}>
              Probar gratis
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-10 px-4 py-8 md:px-8 md:py-12">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Planes y precios</h1>
          <p className="mt-3 text-slate-600">
            Prueba {DIAS_PRUEBA} días gratis, sin tarjeta. Sin contrato: cambias de plan o cancelas cuando quieras.
          </p>
          <p className="mt-4 rounded-xl border border-marca-200 bg-marca-50 px-4 py-3 text-sm text-marca-800">
            Agenda Med está en <strong>versión de prueba</strong> y por ahora es gratis. Estos serán los precios del
            lanzamiento: los primeros {CUPOS_FUNDADOR} médicos tendrán {Math.round(DESCUENTO_FUNDADOR * 100)}% de
            descuento de por vida.
          </p>
        </div>

        <SelectorPlanes />

        <section
          aria-labelledby="centro-medico"
          className="flex flex-col gap-3 rounded-2xl border border-dashed border-slate-300 bg-superficie p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div>
            <h2 id="centro-medico" className="flex items-center gap-2 text-lg font-bold text-slate-900">
              Centros médicos
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                Próximamente
              </span>
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Varios médicos en una misma consulta, con agenda compartida y una secretaria para todos. Desde{" "}
              {CENTRO_MEDICO.desde} médicos.
            </p>
          </div>
          <p className="shrink-0 text-sm text-slate-500">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{formatearPesos(CENTRO_MEDICO.porMedico)}</span>{" "}
            por médico al mes
          </p>
        </section>

        <section aria-labelledby="extras" className="space-y-3">
          <h2 id="extras" className="text-xl font-bold tracking-tight text-slate-900">
            Extras
          </h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {EXTRAS.map((e) => (
              <li key={e.nombre} className="rounded-2xl border border-slate-200 bg-superficie p-5 shadow-sm">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                  {e.nombre}
                  {e.proximamente && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                      Próximamente
                    </span>
                  )}
                </p>
                <p className="mt-1 text-sm text-slate-600">{e.detalle}</p>
                <p className="mt-3 text-sm text-slate-500">
                  <span className="text-xl font-bold text-slate-900 tabular-nums">{formatearPesos(e.precio)}</span> {e.unidad}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="preguntas" className="space-y-3">
          <h2 id="preguntas" className="text-xl font-bold tracking-tight text-slate-900">
            Preguntas frecuentes
          </h2>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
            {PREGUNTAS.map((q) => (
              <details key={q.p} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-semibold text-slate-900 hover:bg-slate-50">
                  {q.p}
                  <span className="text-slate-400 transition group-open:rotate-90" aria-hidden="true">
                    ›
                  </span>
                </summary>
                <p className="px-5 pb-4 text-sm text-slate-600">{q.r}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-linear-to-br from-[#17737a] to-[#0f4c52] px-6 py-8 text-center text-white">
          <h2 className="text-2xl font-bold tracking-tight">Ordena tu consulta desde hoy</h2>
          <p className="mt-2 text-white/85">{DIAS_PRUEBA} días gratis. Sin tarjeta.</p>
          <Link
            href="/registro?modo=medico"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-white px-5 py-2.5 font-semibold text-[#0f4c52] shadow-sm transition hover:bg-white/90"
          >
            Crear mi cuenta
          </Link>
        </section>

        <nav aria-label="Información" className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-slate-500">
          <Link href="/terminos" className="hover:text-marca-700 hover:underline">
            Términos de uso
          </Link>
          <Link href="/privacidad" className="hover:text-marca-700 hover:underline">
            Política de privacidad
          </Link>
        </nav>
      </main>
    </div>
  );
}
