import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { Cargando, Tarjeta } from "@/components/ui";
import { ESTADOS_CITA } from "@/lib/agenda";
import { fechaEnChile, formatearFechaHora, formatearFechaLarga, horaEnChile, horaFin, hoyEnChile } from "@/lib/fechas";
import { clasesColor, leerEtiquetas, nombreColor } from "@/lib/colores";
import { formatearRut } from "@/lib/rut";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { cambiarEstadoCita, eliminarCita, guardarCita } from "../actions";
import { FormularioCita } from "../formulario-cita";
import { AccionesEstado, BotonEliminarCita } from "./acciones-cita";
import { ADELANTE, ATRAS, TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Cita" };

async function DetalleCita({ params }: { params: PageProps<"/agenda/[id]">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const sesion = await obtenerSesion();
  const supabase = await createClient();
  const [{ data: cita }, { data: consulta }] = await Promise.all([
    supabase
      .from("citas")
      .select(
        "id, inicio, duracion_min, motivo, notas, estado, color, paciente:pacientes(id, nombres, apellidos, rut, telefono), controles(id, examenes, estado)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("consultas").select("etiquetas_color").maybeSingle(),
  ]);
  const etiquetas = leerEtiquetas(consulta?.etiquetas_color);
  const { data: aviso } = cita
    ? await supabase
        .from("avisos_cita")
        .select("created_at, estado, email, inicio, confirmada_at")
        .eq("cita_id", cita.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };
  if (!cita || !cita.paciente) notFound();

  const fecha = fechaEnChile(cita.inicio);
  const hora = horaEnChile(cita.inicio);
  const estado = ESTADOS_CITA[cita.estado];
  const control = cita.controles[0];
  const p = cita.paciente;

  return (
    <>
      <div>
        <Link transitionTypes={ATRAS} href={`/agenda?vista=dia&dia=${fecha}`} className="text-sm font-medium text-marca-700">
          ‹ Agenda
        </Link>
        <div className="mt-1 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {hora}–{horaFin(cita.inicio, cita.duracion_min)}
            </h1>
            <p className="text-slate-600">{formatearFechaLarga(fecha, hoyEnChile())}</p>
          </div>
          <span className={`mt-1 shrink-0 rounded-full px-2.5 py-1 text-sm font-medium ${estado.clases}`}>
            {estado.texto}
          </span>
        </div>
      </div>

      <Tarjeta>
        <Link transitionTypes={ADELANTE} href={`/pacientes/${p.id}`} className="-m-1 flex items-center gap-3 rounded-xl p-1 hover:bg-slate-50">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-marca-50 text-sm font-semibold text-marca-700">
            {p.nombres[0]}
            {p.apellidos[0]}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold text-slate-900">
              {p.nombres} {p.apellidos}
            </span>
            <span className="block text-sm text-slate-500">{formatearRut(p.rut)}</span>
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ›
          </span>
        </Link>
        {p.telefono && (
          <a
            href={`tel:${p.telefono.replace(/\s/g, "")}`}
            className="mt-3 inline-flex text-sm font-medium text-marca-700 underline-offset-2 hover:underline"
          >
            Llamar al {p.telefono}
          </a>
        )}
        <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Motivo</dt>
            <dd className="text-right font-medium text-slate-900">{cita.motivo || "—"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Duración</dt>
            <dd className="font-medium text-slate-900">{cita.duracion_min} minutos</dd>
          </div>
          {cita.color && (
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Color</dt>
              <dd className="flex items-center gap-2 font-medium text-slate-900">
                <span className={`size-3 rounded-full ${clasesColor(cita.color).punto}`} aria-hidden="true" />
                {nombreColor(cita.color, etiquetas)}
              </dd>
            </div>
          )}
          {cita.notas && (
            <div>
              <dt className="text-slate-500">Notas</dt>
              <dd className="mt-0.5 whitespace-pre-wrap text-slate-900">{cita.notas}</dd>
            </div>
          )}
        </dl>
        {aviso && aviso.inicio === cita.inicio && (
          <p className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
            <span
              className={`mt-1.5 size-2 shrink-0 rounded-full ${aviso.estado === "enviado" ? "bg-emerald-500" : "bg-red-500"}`}
              aria-hidden="true"
            />
            <span>
              {aviso.estado === "enviado"
                ? `Recordatorio enviado a ${aviso.email} (${formatearFechaHora(aviso.created_at)}).`
                : `No se pudo enviar el recordatorio (${formatearFechaHora(aviso.created_at)}).`}
              {aviso.confirmada_at && (
                <strong className="font-semibold text-emerald-700">
                  {" "}
                  El paciente confirmó desde el correo ({formatearFechaHora(aviso.confirmada_at)}).
                </strong>
              )}
            </span>
          </p>
        )}
        {control && (
          <div className="mt-4 rounded-xl bg-marca-50 p-3 text-sm text-slate-700">
            <p className="font-semibold text-marca-800">Es el control del paciente</p>
            {control.examenes && <p className="mt-0.5">Exámenes: {control.examenes}</p>}
          </div>
        )}
      </Tarjeta>

      <Tarjeta titulo="Estado de la cita">
        <AccionesEstado estado={cita.estado} cambiar={cambiarEstadoCita.bind(null, cita.id)} />
        {cita.estado === "atendida" && (
          <Link transitionTypes={ADELANTE}
            href={`/pacientes/${p.id}#proximo-control`}
            className="mt-3 block rounded-xl bg-marca-50 px-3 py-2.5 text-center text-sm font-semibold text-marca-700 hover:bg-marca-100"
          >
            Indicar el próximo control ›
          </Link>
        )}
      </Tarjeta>

      <details className="group rounded-2xl border border-slate-200 bg-superficie shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between p-4 font-semibold text-slate-900 sm:p-5">
          Cambiar fecha, hora o color
          <span className="text-slate-400 transition group-open:rotate-90" aria-hidden="true">
            ›
          </span>
        </summary>
        <div className="border-t border-slate-100 p-4 sm:p-5">
          <FormularioCita
            accion={guardarCita.bind(null, cita.id, p.id)}
            inicial={{
              fecha,
              hora,
              duracion_min: cita.duracion_min,
              motivo: cita.motivo ?? "",
              notas: cita.notas ?? "",
              color: cita.color ?? "",
            }}
            etiquetas={etiquetas}
            volverA={`/agenda/${cita.id}`}
            textoBoton="Guardar cambios"
          />
        </div>
      </details>

      {sesion.esMedico && (
        <div className="flex justify-end">
          <BotonEliminarCita eliminar={eliminarCita.bind(null, cita.id, fecha)} />
        </div>
      )}
    </>
  );
}

export default function PaginaCita({ params }: PageProps<"/agenda/[id]">) {
  return (
    <TransicionPagina>
      <div className="escalonado mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
        <Suspense fallback={<Cargando />}>
          <DetalleCita params={params} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
