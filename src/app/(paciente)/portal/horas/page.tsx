import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { ADELANTE, TransicionPagina } from "@/components/transicion";
import { Aviso, Cargando, clasesBoton } from "@/components/ui";
import { fechaEnChile, formatearFecha, formatearFechaLarga, horaEnChile, hoyEnChile } from "@/lib/fechas";
import { ESTADOS_SOLICITUD, describirPreferencia } from "@/lib/portal";
import { obtenerSesionPaciente } from "@/lib/sesion-paciente";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { cancelarSolicitud } from "../actions";

export const metadata: Metadata = { title: "Mis horas" };

type Solicitud = Database["public"]["Functions"]["mis_solicitudes"]["Returns"][number];

function estadoVisible(s: Solicitud, ahora: string) {
  if (s.estado === "aceptada" && s.cita_estado === "cancelada") {
    return { texto: "Hora cancelada", clases: "bg-red-50 text-red-700" };
  }
  if (s.estado === "aceptada" && s.cita_inicio && s.cita_inicio < ahora) {
    return { texto: "Hora pasada", clases: "bg-slate-100 text-slate-600" };
  }
  return ESTADOS_SOLICITUD[s.estado];
}

function TarjetaSolicitud({ s, hoy, ahora }: { s: Solicitud; hoy: string; ahora: string }) {
  const estado = estadoVisible(s, ahora);
  const contacto = [s.direccion, s.comuna].filter(Boolean).join(", ");
  const confirmada = s.estado === "aceptada" && s.cita_inicio && s.cita_estado !== "cancelada";

  return (
    <li className="rounded-2xl border border-slate-200 bg-superficie p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">{s.medico_nombre}</p>
          <p className="text-sm text-marca-700">{s.especialidad}</p>
          <p className="text-sm text-slate-500">{s.consulta_nombre}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${estado.clases}`}>{estado.texto}</span>
      </div>

      {confirmada && s.cita_inicio ? (
        <div className="mt-3 rounded-xl bg-marca-50 p-3.5">
          <p className="text-lg font-semibold text-slate-900">
            {formatearFechaLarga(fechaEnChile(s.cita_inicio), hoy)}, {horaEnChile(s.cita_inicio)}
          </p>
          {contacto && <p className="mt-0.5 text-sm text-slate-700">{contacto}</p>}
          {s.telefono && (
            <a
              href={`tel:${s.telefono.replace(/\s/g, "")}`}
              className="mt-1 inline-block text-sm font-semibold text-marca-700 underline-offset-2 hover:underline"
            >
              Llamar a la consulta: {s.telefono}
            </a>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-600">
          <span className="font-medium text-slate-800">{s.motivo}</span> · {describirPreferencia(s.dias, s.franja)}
        </p>
      )}

      {s.respuesta && (
        <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
          <span className="font-semibold">Mensaje de la consulta:</span> {s.respuesta}
        </p>
      )}

      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500">
        <span>Pedida el {formatearFecha(fechaEnChile(s.created_at))}</span>
        {s.estado === "pendiente" && (
          <BotonConfirmar
            accion={cancelarSolicitud.bind(null, s.id)}
            pregunta="¿Cancelar esta solicitud de hora?"
          >
            Cancelar solicitud
          </BotonConfirmar>
        )}
        {s.estado === "rechazada" && (
          <Link
            transitionTypes={ADELANTE}
            href={`/portal/medicos/${s.consulta_id}`}
            className="text-sm font-semibold text-marca-700 underline-offset-2 hover:underline"
          >
            Pedir de nuevo
          </Link>
        )}
      </div>
    </li>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-base font-semibold text-slate-900">{titulo}</h2>
      <ul className="escalonado space-y-3">{children}</ul>
    </section>
  );
}

async function ListaHoras({ searchParams }: { searchParams: PageProps<"/portal/horas">["searchParams"] }) {
  await obtenerSesionPaciente();
  const { enviada } = await searchParams;
  const supabase = await createClient();
  const { data: solicitudes, error } = await supabase.rpc("mis_solicitudes");
  const hoy = hoyEnChile();
  const ahora = new Date().toISOString();

  if (error) {
    return <p className="py-10 text-center text-red-700">No se pudieron cargar tus horas. Intenta de nuevo.</p>;
  }

  const lista = solicitudes ?? [];
  const proximas = lista
    .filter((s) => s.estado === "aceptada" && s.cita_inicio && s.cita_inicio >= ahora && s.cita_estado !== "cancelada")
    .sort((a, b) => (a.cita_inicio ?? "").localeCompare(b.cita_inicio ?? ""));
  const pendientes = lista.filter((s) => s.estado === "pendiente");
  const historial = lista.filter((s) => !proximas.includes(s) && !pendientes.includes(s));

  return (
    <>
      {enviada === "1" && (
        <Aviso tipo="ok">
          <p className="font-semibold">Solicitud enviada</p>
          <p className="mt-1">La consulta revisará tu solicitud y te asignará día y hora. Te avisaremos por correo.</p>
        </Aviso>
      )}

      {lista.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-superficie px-6 py-12 text-center">
          <p className="font-semibold text-slate-900">Aún no has pedido horas</p>
          <p className="mt-1 text-sm text-slate-500">Busca a tu médico y pídele hora en pocos pasos.</p>
          <Link transitionTypes={ADELANTE} href="/portal" className={`${clasesBoton} mt-4`}>
            Buscar médico
          </Link>
        </div>
      ) : (
        <>
          {proximas.length > 0 && (
            <Seccion titulo="Próximas horas">
              {proximas.map((s) => (
                <TarjetaSolicitud key={s.id} s={s} hoy={hoy} ahora={ahora} />
              ))}
            </Seccion>
          )}
          {pendientes.length > 0 && (
            <Seccion titulo="Esperando respuesta">
              {pendientes.map((s) => (
                <TarjetaSolicitud key={s.id} s={s} hoy={hoy} ahora={ahora} />
              ))}
            </Seccion>
          )}
          {historial.length > 0 && (
            <Seccion titulo="Historial">
              {historial.map((s) => (
                <TarjetaSolicitud key={s.id} s={s} hoy={hoy} ahora={ahora} />
              ))}
            </Seccion>
          )}
        </>
      )}
    </>
  );
}

export default function PaginaMisHoras({ searchParams }: PageProps<"/portal/horas">) {
  return (
    <TransicionPagina>
      <div className="escalonado space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Mis horas</h1>
          <p className="text-sm text-slate-500">Tus solicitudes y las horas que te confirmaron.</p>
        </div>
        <Suspense fallback={<Cargando />}>
          <ListaHoras searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
