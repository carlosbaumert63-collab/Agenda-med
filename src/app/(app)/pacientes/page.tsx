import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, clasesBoton } from "@/components/ui";
import { palabrasDeBusqueda } from "@/lib/busqueda";
import { calcularEdad } from "@/lib/fechas";
import { formatearRut } from "@/lib/rut";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { ADELANTE, TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Pacientes" };

const LIMITE = 50;

async function ListaPacientes({ q }: { q: string }) {
  await obtenerSesion();
  const supabase = await createClient();
  let consulta = supabase
    .from("pacientes")
    .select("id, rut, nombres, apellidos, fecha_nacimiento, acepta_recordatorios, prevision, telefono, comuna", {
      count: "exact",
    })
    .order("apellidos")
    .order("nombres")
    .limit(LIMITE);
  for (const palabra of palabrasDeBusqueda(q)) {
    consulta = consulta.ilike("busqueda", `%${palabra}%`);
  }
  const { data: pacientes, count, error } = await consulta;

  if (error) {
    return <p className="py-10 text-center text-red-700">No se pudo cargar la lista. Intenta de nuevo.</p>;
  }

  if (!pacientes.length) {
    return q ? (
      <p className="py-10 text-center text-slate-500">No hay pacientes que coincidan con «{q}».</p>
    ) : (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-superficie px-6 py-12 text-center">
        <p className="font-semibold text-slate-900">Aún no hay pacientes</p>
        <p className="mt-1 text-sm text-slate-500">Registra el primero para empezar a usar la agenda.</p>
        <Link transitionTypes={ADELANTE} href="/pacientes/nuevo" className={`${clasesBoton} mt-5`}>
          Registrar paciente
        </Link>
      </div>
    );
  }

  // En computador la lista se ve como tabla: estas columnas se comparten entre encabezado y filas.
  const columnas = "@4xl:grid @4xl:grid-cols-[minmax(0,2.4fr)_8rem_4.5rem_7rem_minmax(0,1.2fr)_minmax(0,1fr)_7.5rem_1rem] @4xl:gap-4";
  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
        <div
          aria-hidden="true"
          className={`hidden border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 ${columnas}`}
        >
          <span>Paciente</span>
          <span>RUT</span>
          <span>Edad</span>
          <span>Previsión</span>
          <span>Teléfono</span>
          <span>Comuna</span>
          <span>Recordatorios</span>
          <span />
        </div>
        <ul className="escalonado divide-y divide-slate-100">
          {pacientes.map((p) => (
            <li key={p.id}>
              <Link transitionTypes={ADELANTE}
                href={`/pacientes/${p.id}`}
                className={`flex items-center gap-3 px-3.5 py-3 transition hover:bg-slate-50 active:bg-slate-100 @4xl:items-center @4xl:px-4 @4xl:py-2.5 ${columnas}`}
              >
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-marca-50 text-sm font-semibold text-marca-700 @4xl:size-8 @4xl:text-xs">
                    {p.nombres[0]}
                    {p.apellidos[0]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-slate-900">
                      {p.apellidos}, {p.nombres}
                    </span>
                    <span className="block text-sm text-slate-500 @4xl:hidden">
                      {formatearRut(p.rut)}
                      {p.fecha_nacimiento && ` · ${calcularEdad(p.fecha_nacimiento)} años`}
                    </span>
                  </span>
                </span>
                <span className="hidden text-sm tabular-nums text-slate-700 @4xl:block">{formatearRut(p.rut)}</span>
                <span className="hidden text-sm tabular-nums text-slate-700 @4xl:block">
                  {p.fecha_nacimiento ? `${calcularEdad(p.fecha_nacimiento)} años` : "—"}
                </span>
                <span className="hidden truncate text-sm text-slate-700 @4xl:block">{p.prevision || "—"}</span>
                <span className="hidden truncate text-sm tabular-nums text-slate-700 @4xl:block">{p.telefono || "—"}</span>
                <span className="hidden truncate text-sm text-slate-700 @4xl:block">{p.comuna || "—"}</span>
                <span className="hidden shrink-0 sm:block">
                  {p.acepta_recordatorios ? (
                    <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 @4xl:inline">
                      Sí
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                      <span className="@4xl:hidden">Sin recordatorios</span>
                      <span className="hidden @4xl:inline">No</span>
                    </span>
                  )}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {count !== null && count > LIMITE && (
        <p className="text-center text-sm text-slate-500">
          Mostrando {LIMITE} de {count}. Usa el buscador para encontrar a los demás.
        </p>
      )}
    </div>
  );
}

async function Resultados({ searchParams }: { searchParams: PageProps<"/pacientes">["searchParams"] }) {
  const { q } = await searchParams;
  const texto = typeof q === "string" ? q.trim().slice(0, 80) : "";
  return (
    <>
      <form role="search" className="relative @4xl:max-w-md">
        <label htmlFor="buscar" className="sr-only">
          Buscar paciente
        </label>
        <input
          id="buscar"
          name="q"
          type="search"
          defaultValue={texto}
          placeholder="Buscar por nombre o RUT"
          autoComplete="off"
          className="block w-full rounded-xl border border-slate-300 bg-superficie py-2.5 pl-11 pr-4 shadow-sm outline-none focus:border-marca-500 focus:ring-4 focus:ring-marca-100"
        />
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
      </form>
      <Suspense key={texto} fallback={<Cargando texto="Buscando…" />}>
        <ListaPacientes q={texto} />
      </Suspense>
    </>
  );
}

export default function PaginaPacientes({ searchParams }: PageProps<"/pacientes">) {
  return (
    <TransicionPagina>
      <div className="escalonado space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Pacientes</h1>
          <Link transitionTypes={ADELANTE} href="/pacientes/nuevo" className={`${clasesBoton} py-2.5`}>
            <span aria-hidden="true" className="text-lg leading-none">
              +
            </span>
            Nuevo
          </Link>
        </div>
        <Suspense fallback={<Cargando />}>
          <Resultados searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
