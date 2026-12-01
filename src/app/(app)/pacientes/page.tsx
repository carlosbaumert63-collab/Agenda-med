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
    .select("id, rut, nombres, apellidos, fecha_nacimiento, acepta_recordatorios", { count: "exact" })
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

  return (
    <div className="space-y-2">
      <ul className="escalonado divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
        {pacientes.map((p) => (
          <li key={p.id}>
            <Link transitionTypes={ADELANTE}
              href={`/pacientes/${p.id}`}
              className="flex items-center gap-3 px-3.5 py-3 transition hover:bg-slate-50 active:bg-slate-100"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-marca-50 text-sm font-semibold text-marca-700">
                {p.nombres[0]}
                {p.apellidos[0]}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-slate-900">
                  {p.apellidos}, {p.nombres}
                </span>
                <span className="block text-sm text-slate-500">
                  {formatearRut(p.rut)}
                  {p.fecha_nacimiento && ` · ${calcularEdad(p.fecha_nacimiento)} años`}
                </span>
              </span>
              {!p.acepta_recordatorios && (
                <span className="hidden shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 sm:inline">
                  Sin recordatorios
                </span>
              )}
              <span className="text-slate-300" aria-hidden="true">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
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
      <form role="search" className="relative">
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
