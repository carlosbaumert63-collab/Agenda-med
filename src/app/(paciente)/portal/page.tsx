import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { ADELANTE, TransicionPagina } from "@/components/transicion";
import { Cargando, CampoSelect, clasesBoton, clasesBotonSecundario } from "@/components/ui";
import { PREVISIONES_ATENCION, VALORES_MAXIMOS, formatearPesos } from "@/lib/portal";
import { obtenerSesionPaciente } from "@/lib/sesion-paciente";
import { createClient } from "@/lib/supabase/server";
import { DatosMedico } from "./datos-medico";

export const metadata: Metadata = { title: "Buscar médico" };

type Filtros = { q: string; especialidad: string; comuna: string; prevision: string; valor: string };

function leerFiltros(params: Record<string, string | string[] | undefined>): Filtros {
  const texto = (clave: string) => {
    const v = params[clave];
    return typeof v === "string" ? v.trim().slice(0, 100) : "";
  };
  const valor = texto("valor");
  return {
    q: texto("q"),
    especialidad: texto("especialidad"),
    comuna: texto("comuna"),
    prevision: (PREVISIONES_ATENCION as readonly string[]).includes(texto("prevision")) ? texto("prevision") : "",
    valor: VALORES_MAXIMOS.some((v) => String(v) === valor) ? valor : "",
  };
}

async function Buscador({ searchParams }: { searchParams: PageProps<"/portal">["searchParams"] }) {
  await obtenerSesionPaciente();
  const f = leerFiltros(await searchParams);
  const supabase = await createClient();
  const [{ data: opciones }, { data: medicos, error }] = await Promise.all([
    supabase.rpc("opciones_buscador"),
    supabase.rpc("buscar_medicos", {
      p_texto: f.q || null,
      p_especialidad: f.especialidad || null,
      p_comuna: f.comuna || null,
      p_prevision: f.prevision || null,
      p_valor_max: f.valor ? Number(f.valor) : null,
    }),
  ]);

  const especialidades = (opciones ?? []).filter((o) => o.tipo === "especialidad").map((o) => o.valor);
  const comunas = (opciones ?? []).filter((o) => o.tipo === "comuna").map((o) => o.valor);
  const activos = [f.especialidad, f.comuna, f.prevision, f.valor].filter(Boolean).length;
  const hayBusqueda = activos > 0 || f.q !== "";

  return (
    <>
      <Form action="/portal" className="space-y-3">
        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Nombre del médico, consulta o especialidad</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              name="q"
              defaultValue={f.q}
              placeholder="Nombre del médico o consulta"
              autoComplete="off"
              enterKeyHint="search"
              className="block w-full rounded-xl border border-slate-300 bg-superficie py-2.5 pl-11 pr-3.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100"
            />
          </label>
          <button type="submit" className={`${clasesBoton} px-4`}>
            Buscar
          </button>
        </div>

        <details className="group rounded-2xl border border-slate-200 bg-superficie shadow-sm" open={activos > 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-semibold text-slate-800">
            <span className="flex items-center gap-2">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5" aria-hidden="true">
                <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
              </svg>
              Filtros
              {activos > 0 && (
                <span className="rounded-full bg-marca-600 px-2 py-0.5 text-xs font-semibold text-white">{activos}</span>
              )}
            </span>
            <span className="text-slate-400 transition group-open:rotate-90" aria-hidden="true">
              ›
            </span>
          </summary>
          <div className="grid gap-3 border-t border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <CampoSelect
              label="Especialidad"
              name="especialidad"
              defaultValue={f.especialidad}
              opciones={[{ valor: "", texto: "Todas" }, ...especialidades.map((e) => ({ valor: e, texto: e }))]}
            />
            <CampoSelect
              label="Comuna"
              name="comuna"
              defaultValue={f.comuna}
              opciones={[{ valor: "", texto: "Todas" }, ...comunas.map((c) => ({ valor: c, texto: c }))]}
            />
            <CampoSelect
              label="Previsión"
              name="prevision"
              defaultValue={f.prevision}
              opciones={[
                { valor: "", texto: "Cualquiera" },
                ...PREVISIONES_ATENCION.map((p) => ({ valor: p, texto: p })),
              ]}
            />
            <CampoSelect
              label="Valor de la consulta"
              name="valor"
              defaultValue={f.valor}
              opciones={[
                { valor: "", texto: "Cualquier valor" },
                ...VALORES_MAXIMOS.map((v) => ({ valor: String(v), texto: `Hasta ${formatearPesos(v)}` })),
              ]}
            />
            <div className="flex gap-2 sm:col-span-2 lg:col-span-4 lg:justify-end">
              <button type="submit" className={`${clasesBoton} flex-1 lg:flex-none`}>
                Ver resultados
              </button>
              {hayBusqueda && (
                <Link href="/portal" className={clasesBotonSecundario}>
                  Limpiar
                </Link>
              )}
            </div>
          </div>
        </details>
      </Form>

      {error ? (
        <p className="py-10 text-center text-red-700">No se pudo hacer la búsqueda. Intenta de nuevo.</p>
      ) : !medicos?.length ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-superficie px-6 py-12 text-center">
          <p className="font-semibold text-slate-900">
            {hayBusqueda ? "No encontramos médicos con esa búsqueda" : "Aún no hay médicos en el buscador"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {hayBusqueda
              ? "Prueba con otro nombre o quita algunos filtros."
              : "Esta es una versión de prueba: pronto se irán sumando médicos."}
          </p>
        </div>
      ) : (
        <section aria-label="Resultados" className="space-y-2">
          <p className="px-1 text-sm text-slate-500">
            {medicos.length === 1 ? "1 médico" : `${medicos.length} médicos`}
          </p>
          <ul className="escalonado space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
            {medicos.map((m) => (
              <li key={m.consulta_id}>
                <Link
                  transitionTypes={ADELANTE}
                  href={`/portal/medicos/${m.consulta_id}`}
                  className="flex h-full items-center gap-3 rounded-2xl border border-slate-200 bg-superficie p-4 shadow-sm transition hover:border-marca-200 active:scale-[0.99]"
                >
                  <span className="min-w-0 flex-1">
                    <DatosMedico m={m} />
                  </span>
                  <span className="text-xl text-slate-300" aria-hidden="true">
                    ›
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function PaginaBuscar({ searchParams }: PageProps<"/portal">) {
  return (
    <TransicionPagina>
      <div className="escalonado space-y-3 sm:space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Buscar médico</h1>
          <p className="text-sm text-slate-500">Encuentra a tu médico y pídele hora.</p>
        </div>
        <Suspense fallback={<Cargando />}>
          <Buscador searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
