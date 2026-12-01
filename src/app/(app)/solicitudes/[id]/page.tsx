import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ADELANTE, ATRAS, TransicionPagina } from "@/components/transicion";
import { Cargando, Tarjeta } from "@/components/ui";
import { fechaEnChile, formatearFechaHora, formatearFechaLarga, horaEnChile, hoyEnChile } from "@/lib/fechas";
import { ESTADOS_SOLICITUD, describirPreferencia, horaSugerida, proximaFechaPreferida } from "@/lib/portal";
import { formatearRut } from "@/lib/rut";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { aceptarSolicitud, rechazarSolicitud } from "../actions";
import { FormularioAceptar, FormularioRechazar } from "./formularios";

export const metadata: Metadata = { title: "Solicitud de hora" };

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <dt className="text-slate-500">{etiqueta}</dt>
      <dd className="text-right font-medium text-slate-900">{children || "—"}</dd>
    </div>
  );
}

async function Detalle({ params }: { params: PageProps<"/solicitudes/[id]">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  await obtenerSesion();
  const supabase = await createClient();
  const { data: s } = await supabase
    .from("solicitudes")
    .select(
      "id, created_at, estado, motivo, dias, franja, comentario, acepta_recordatorios, respuesta, respondida_at, cuenta:cuentas_paciente(nombres, apellidos, rut, telefono, email), cita:citas(id, inicio)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!s || !s.cuenta) notFound();

  const { data: ficha } = await supabase.from("pacientes").select("id").eq("rut", s.cuenta.rut).maybeSingle();
  const hoy = hoyEnChile();
  const nombre = `${s.cuenta.nombres} ${s.cuenta.apellidos}`;
  const estado = ESTADOS_SOLICITUD[s.estado];

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{nombre}</h1>
          <p className="text-sm text-slate-500">Pidió hora el {formatearFechaHora(s.created_at)}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${estado.clases}`}>
          {s.estado === "pendiente" ? "Por responder" : estado.texto}
        </span>
      </div>

      <Tarjeta titulo="Lo que pide">
        <p className="font-medium text-slate-900">{s.motivo}</p>
        <p className="mt-1 text-sm text-slate-700">Le acomoda: {describirPreferencia(s.dias, s.franja)}</p>
        {s.comentario && <p className="mt-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">{s.comentario}</p>}
      </Tarjeta>

      <Tarjeta titulo="Datos del paciente">
        <dl className="divide-y divide-slate-100">
          <Dato etiqueta="RUT">{formatearRut(s.cuenta.rut)}</Dato>
          <Dato etiqueta="Teléfono">
            {s.cuenta.telefono && (
              <a href={`tel:${s.cuenta.telefono.replace(/\s/g, "")}`} className="text-marca-700 hover:underline">
                {s.cuenta.telefono}
              </a>
            )}
          </Dato>
          <Dato etiqueta="Correo">
            <a href={`mailto:${s.cuenta.email}`} className="break-all text-marca-700 hover:underline">
              {s.cuenta.email}
            </a>
          </Dato>
          <Dato etiqueta="Recordatorios por correo">{s.acepta_recordatorios ? "Sí, los autorizó" : "No"}</Dato>
        </dl>
        {ficha && (
          <Link
            transitionTypes={ADELANTE}
            href={`/pacientes/${ficha.id}`}
            className="mt-2 inline-block text-sm font-semibold text-marca-700 underline-offset-2 hover:underline"
          >
            Ya es tu paciente: ver ficha ›
          </Link>
        )}
      </Tarjeta>

      {s.estado === "pendiente" ? (
        <>
          <Tarjeta titulo="Asignar hora">
            <FormularioAceptar
              accion={aceptarSolicitud.bind(null, s.id)}
              fecha={proximaFechaPreferida(hoy, s.dias)}
              hora={horaSugerida(s.franja)}
              hoy={hoy}
            />
          </Tarjeta>
          <details className="group rounded-2xl border border-slate-200 bg-superficie shadow-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-3 text-sm font-semibold text-slate-800">
              No puedo atenderlo
              <span className="text-slate-400 transition group-open:rotate-90" aria-hidden="true">
                ›
              </span>
            </summary>
            <div className="border-t border-slate-100 p-4">
              <FormularioRechazar accion={rechazarSolicitud.bind(null, s.id)} />
            </div>
          </details>
        </>
      ) : (
        <Tarjeta titulo="Respuesta">
          {s.cita ? (
            <Link transitionTypes={ADELANTE} href={`/agenda/${s.cita.id}`} className="block">
              <span className="block font-semibold text-slate-900">
                {formatearFechaLarga(fechaEnChile(s.cita.inicio), hoy)}, {horaEnChile(s.cita.inicio)}
              </span>
              <span className="text-sm font-semibold text-marca-700">Ver la cita ›</span>
            </Link>
          ) : (
            <p className="text-sm text-slate-700">
              {s.estado === "cancelada" ? "El paciente canceló la solicitud." : "Rechazaste esta solicitud."}
            </p>
          )}
          {s.respuesta && <p className="mt-2 text-sm text-slate-600">Mensaje enviado: {s.respuesta}</p>}
        </Tarjeta>
      )}
    </>
  );
}

export default function PaginaSolicitud({ params }: PageProps<"/solicitudes/[id]">) {
  return (
    <TransicionPagina>
      <div className="escalonado mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
        <Link
          transitionTypes={ATRAS}
          href="/solicitudes"
          className="inline-block text-sm font-medium text-marca-700 underline-offset-2 hover:underline"
        >
          ‹ Solicitudes
        </Link>
        <Suspense fallback={<Cargando />}>
          <Detalle params={params} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
