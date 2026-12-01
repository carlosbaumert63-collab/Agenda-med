import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { Cargando, Tarjeta, clasesBotonSecundario } from "@/components/ui";
import { palabrasDeBusqueda } from "@/lib/busqueda";
import { esFecha, esHora, formatearFecha, hoyEnChile } from "@/lib/fechas";
import { leerEtiquetas } from "@/lib/colores";
import { formatearRut } from "@/lib/rut";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { guardarCita } from "../actions";
import { FormularioCita } from "../formulario-cita";
import { ADELANTE, ATRAS, TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Nueva cita" };

type Params = PageProps<"/agenda/nueva">["searchParams"];

function texto(v: string | string[] | undefined) {
  return typeof v === "string" ? v : "";
}

async function ElegirPaciente({ q, fecha, hora }: { q: string; fecha: string; hora: string }) {
  const supabase = await createClient();
  let consulta = supabase
    .from("pacientes")
    .select("id, rut, nombres, apellidos")
    .order("apellidos")
    .order("nombres")
    .limit(20);
  for (const palabra of palabrasDeBusqueda(q)) consulta = consulta.ilike("busqueda", `%${palabra}%`);
  const { data: pacientes } = await consulta;

  return (
    <Tarjeta titulo="¿Para qué paciente?">
      <form role="search" className="mb-3 flex gap-2">
        <input type="hidden" name="fecha" value={fecha} />
        {hora && <input type="hidden" name="hora" value={hora} />}
        <label htmlFor="buscar-paciente" className="sr-only">
          Buscar paciente
        </label>
        <input
          id="buscar-paciente"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Buscar por nombre o RUT"
          autoComplete="off"
          className="block w-full rounded-xl border border-slate-300 bg-superficie px-3 py-2.5 shadow-sm outline-none focus:border-marca-500 focus:ring-4 focus:ring-marca-100"
        />
        <button type="submit" className={`${clasesBotonSecundario} shrink-0 py-2`}>
          Buscar
        </button>
      </form>
      {pacientes?.length ? (
        <ul className="-mx-1 divide-y divide-slate-100">
          {pacientes.map((p) => (
            <li key={p.id}>
              <Link
                href={`/agenda/nueva?paciente=${p.id}&fecha=${fecha}${hora ? `&hora=${hora}` : ""}`}
                className="flex items-center justify-between gap-3 rounded-lg px-1 py-3 hover:bg-slate-50"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-slate-900">
                    {p.apellidos}, {p.nombres}
                  </span>
                  <span className="block text-sm text-slate-500">{formatearRut(p.rut)}</span>
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-4 text-center text-sm text-slate-500">
          {q ? `No hay pacientes que coincidan con «${q}».` : "Aún no hay pacientes registrados."}
        </p>
      )}
      <div className="mt-3 border-t border-slate-100 pt-3 text-center">
        <Link transitionTypes={ADELANTE} href="/pacientes/nuevo" className="text-sm font-semibold text-marca-700">
          + Registrar un paciente nuevo
        </Link>
      </div>
    </Tarjeta>
  );
}

async function NuevaCita({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  await obtenerSesion();
  const hoy = hoyEnChile();
  const fecha = esFecha(texto(params.fecha)) ? texto(params.fecha) : hoy;
  const pacienteId = texto(params.paciente);
  const hora = esHora(texto(params.hora)) ? texto(params.hora) : "";
  const volverA = `/agenda?vista=dia&dia=${fecha}`;

  if (!pacienteId) {
    return <ElegirPaciente q={texto(params.q).trim().slice(0, 80)} fecha={fecha} hora={hora} />;
  }
  if (!z.uuid().safeParse(pacienteId).success) notFound();

  const supabase = await createClient();
  const [{ data: paciente }, { data: control }, { data: consulta }] = await Promise.all([
    supabase.from("pacientes").select("id, nombres, apellidos, rut").eq("id", pacienteId).maybeSingle(),
    supabase
      .from("controles")
      .select("id, fecha_objetivo, examenes")
      .eq("paciente_id", pacienteId)
      .eq("estado", "pendiente")
      .maybeSingle(),
    supabase.from("consultas").select("etiquetas_color").maybeSingle(),
  ]);
  if (!paciente) notFound();

  const controlParam = texto(params.control);

  return (
    <>
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-superficie p-4 shadow-sm">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-marca-50 text-sm font-semibold text-marca-700">
          {paciente.nombres[0]}
          {paciente.apellidos[0]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">
            {paciente.nombres} {paciente.apellidos}
          </p>
          <p className="text-sm text-slate-500">{formatearRut(paciente.rut)}</p>
        </div>
        <Link href={`/agenda/nueva?fecha=${fecha}${hora ? `&hora=${hora}` : ""}`} className="text-sm font-medium text-marca-700">
          Cambiar
        </Link>
      </div>
      <Tarjeta>
        <FormularioCita
          accion={guardarCita.bind(null, null, paciente.id)}
          inicial={{
            fecha: control && controlParam === control.id && !params.fecha ? control.fecha_objetivo : fecha,
            hora,
            duracion_min: 30,
            motivo: control ? "Control" : "",
            notas: "",
            color: "",
          }}
          etiquetas={leerEtiquetas(consulta?.etiquetas_color)}
          control={
            control
              ? {
                  id: control.id,
                  descripcion: `Control indicado para aprox. el ${formatearFecha(control.fecha_objetivo)}${
                    control.examenes ? `. Exámenes: ${control.examenes}` : ""
                  }`,
                  marcado: true,
                }
              : null
          }
          volverA={volverA}
          textoBoton="Agendar cita"
        />
      </Tarjeta>
    </>
  );
}

export default function PaginaNuevaCita({ searchParams }: PageProps<"/agenda/nueva">) {
  return (
    <TransicionPagina>
      <div className="escalonado mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
        <div>
          <Link transitionTypes={ATRAS} href="/agenda" className="text-sm font-medium text-marca-700">
            ‹ Agenda
          </Link>
          <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Nueva cita</h1>
        </div>
        <Suspense fallback={<Cargando />}>
          <NuevaCita searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
