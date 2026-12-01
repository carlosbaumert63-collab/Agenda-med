import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, clasesBoton, clasesBotonSecundario } from "@/components/ui";
import { ESTADOS_ACTIVOS, ESTADOS_CITA } from "@/lib/agenda";
import {
  esFecha,
  fechaEnChile,
  formatearFechaLarga,
  formatearMes,
  horaEnChile,
  horaFin,
  hoyEnChile,
  inicioSemana,
  momentoChile,
  partesDia,
  sumarDias,
} from "@/lib/fechas";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Agenda" };

function Flecha({ izquierda }: { izquierda?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="size-5" aria-hidden="true">
      <path d={izquierda ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

async function Agenda({ searchParams }: { searchParams: PageProps<"/agenda">["searchParams"] }) {
  const { dia } = await searchParams;
  await obtenerSesion();
  const hoy = hoyEnChile();
  const fecha = typeof dia === "string" && esFecha(dia) ? dia : hoy;
  const lunes = inicioSemana(fecha);
  const diasSemana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));

  const supabase = await createClient();
  const [{ data: semana }, { data: citas, error }] = await Promise.all([
    supabase
      .from("citas")
      .select("inicio")
      .gte("inicio", momentoChile(lunes))
      .lt("inicio", momentoChile(sumarDias(lunes, 7)))
      .in("estado", ESTADOS_ACTIVOS),
    supabase
      .from("citas")
      .select("id, inicio, duracion_min, motivo, estado, paciente:pacientes(nombres, apellidos), controles(id)")
      .gte("inicio", momentoChile(fecha))
      .lt("inicio", momentoChile(sumarDias(fecha, 1)))
      .order("inicio"),
  ]);

  const porDia = new Map<string, number>();
  for (const c of semana ?? []) {
    const d = fechaEnChile(c.inicio);
    porDia.set(d, (porDia.get(d) ?? 0) + 1);
  }
  const activas = (citas ?? []).filter((c) => ESTADOS_ACTIVOS.includes(c.estado)).length;

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Agenda</h1>
        <Link href={`/agenda/nueva?fecha=${fecha}`} className={`${clasesBoton} py-2.5`}>
          <span aria-hidden="true" className="text-lg leading-none">
            +
          </span>
          Nueva cita
        </Link>
      </div>

      <section aria-label="Semana" className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="mb-2 flex items-center justify-between gap-2">
          <Link
            href={`/agenda?dia=${sumarDias(fecha, -7)}`}
            aria-label="Semana anterior"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          >
            <Flecha izquierda />
          </Link>
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-slate-800">{formatearMes(fecha)}</p>
            {fecha !== hoy && (
              <Link
                href="/agenda"
                className="rounded-full bg-marca-50 px-2.5 py-0.5 text-xs font-semibold text-marca-700 hover:bg-marca-100"
              >
                Hoy
              </Link>
            )}
          </div>
          <Link
            href={`/agenda?dia=${sumarDias(fecha, 7)}`}
            aria-label="Semana siguiente"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          >
            <Flecha />
          </Link>
        </div>
        <ol className="grid grid-cols-7 gap-1">
          {diasSemana.map((d) => {
            const { dia: nombre, numero } = partesDia(d);
            const seleccionado = d === fecha;
            const cantidad = porDia.get(d) ?? 0;
            return (
              <li key={d}>
                <Link
                  href={`/agenda?dia=${d}`}
                  aria-current={seleccionado ? "date" : undefined}
                  aria-label={`${formatearFechaLarga(d, hoy)}: ${cantidad} citas`}
                  className={`flex flex-col items-center gap-0.5 rounded-xl py-2 transition ${
                    seleccionado
                      ? "bg-marca-600 text-white shadow-sm"
                      : d === hoy
                        ? "bg-marca-50 text-marca-800"
                        : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span className={`text-[11px] font-medium uppercase ${seleccionado ? "text-marca-100" : "text-slate-500"}`}>
                    {nombre}
                  </span>
                  <span className="text-lg font-semibold leading-none">{numero}</span>
                  <span
                    className={`mt-0.5 h-1.5 min-w-1.5 rounded-full px-0.5 text-[9px] leading-none ${
                      cantidad ? (seleccionado ? "bg-white" : "bg-marca-500") : "bg-transparent"
                    }`}
                  />
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="titulo-dia" className="space-y-2">
        <h2 id="titulo-dia" className="flex items-baseline justify-between px-1">
          <span className="text-base font-semibold text-slate-900">{formatearFechaLarga(fecha, hoy)}</span>
          <span className="text-sm text-slate-500">
            {activas === 1 ? "1 cita" : `${activas} citas`}
          </span>
        </h2>

        {error ? (
          <p className="py-10 text-center text-red-700">No se pudo cargar la agenda. Intenta de nuevo.</p>
        ) : !citas?.length ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
            <p className="font-semibold text-slate-900">No hay citas este día</p>
            <Link href={`/agenda/nueva?fecha=${fecha}`} className={`${clasesBotonSecundario} mt-4`}>
              Agendar una cita
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {citas.map((c) => {
              const inactiva = !ESTADOS_ACTIVOS.includes(c.estado);
              const estado = ESTADOS_CITA[c.estado];
              return (
                <li key={c.id}>
                  <Link
                    href={`/agenda/${c.id}`}
                    className={`flex items-center gap-3 px-4 py-3.5 transition hover:bg-slate-50 active:bg-slate-100 ${
                      inactiva ? "opacity-60" : ""
                    }`}
                  >
                    <span className="w-14 shrink-0 text-center">
                      <span className="block font-semibold tabular-nums text-slate-900">{horaEnChile(c.inicio)}</span>
                      <span className="block text-xs tabular-nums text-slate-500">
                        {horaFin(c.inicio, c.duracion_min)}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1 border-l border-slate-200 pl-3">
                      <span className={`block truncate font-semibold text-slate-900 ${inactiva ? "line-through" : ""}`}>
                        {c.paciente ? `${c.paciente.nombres} ${c.paciente.apellidos}` : "Paciente"}
                      </span>
                      <span className="flex items-center gap-1.5 truncate text-sm text-slate-500">
                        {c.controles.length > 0 && (
                          <span className="rounded bg-marca-50 px-1.5 text-xs font-semibold text-marca-700">Control</span>
                        )}
                        {!(c.controles.length > 0 && c.motivo?.trim().toLowerCase() === "control") && c.motivo}
                      </span>
                    </span>
                    {c.estado !== "agendada" && (
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${estado.clases}`}>
                        {estado.texto}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

export default function PaginaAgenda({ searchParams }: PageProps<"/agenda">) {
  return (
    <div className="space-y-4">
      <Suspense fallback={<Cargando />}>
        <Agenda searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
