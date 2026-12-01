import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { ADELANTE, TransicionPagina } from "@/components/transicion";
import { Aviso, Cargando, clasesBoton } from "@/components/ui";
import {
  fechaEnChile,
  formatearDiaMes,
  formatearFecha,
  formatearFechaLarga,
  horaEnChile,
  hoyEnChile,
} from "@/lib/fechas";
import { ESTADOS_SOLICITUD, describirPreferencia } from "@/lib/portal";
import { obtenerSesionPaciente } from "@/lib/sesion-paciente";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { cancelarSolicitud } from "../actions";

export const metadata: Metadata = { title: "Mis horas" };

type Funciones = Database["public"]["Functions"];
type Solicitud = Funciones["mis_solicitudes"]["Returns"][number];
type Control = Funciones["mis_controles"]["Returns"][number];

/** Una hora agendada, venga de una solicitud o de la agenda del médico. */
type Hora = {
  citaId: string;
  inicio: string;
  cancelada: boolean;
  medico: string | null;
  especialidad: string | null;
  consulta: string;
  lugar: string;
  telefono: string | null;
  motivo: string | null;
  mensaje: string | null;
};

function Encabezado({
  medico,
  especialidad,
  consulta,
  insignia,
}: {
  medico: string | null;
  especialidad: string | null;
  consulta: string;
  insignia?: { texto: string; clases: string };
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="font-semibold text-slate-900">{medico ?? consulta}</p>
        {especialidad && <p className="text-sm text-marca-700">{especialidad}</p>}
        <p className="text-sm text-slate-500">{consulta}</p>
      </div>
      {insignia && (
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${insignia.clases}`}>
          {insignia.texto}
        </span>
      )}
    </div>
  );
}

function Telefono({ numero }: { numero: string | null }) {
  if (!numero) return null;
  return (
    <a
      href={`tel:${numero.replace(/\s/g, "")}`}
      className="mt-1 inline-block text-sm font-semibold text-marca-700 underline-offset-2 hover:underline"
    >
      Llamar a la consulta: {numero}
    </a>
  );
}

function TarjetaHora({ h, hoy }: { h: Hora; hoy: string }) {
  return (
    <li className="rounded-2xl border border-slate-200 bg-superficie p-4 shadow-sm">
      <Encabezado
        medico={h.medico}
        especialidad={h.especialidad}
        consulta={h.consulta}
        insignia={
          h.cancelada
            ? { texto: "Cancelada", clases: "bg-red-50 text-red-700" }
            : { texto: "Hora confirmada", clases: "bg-emerald-50 text-emerald-700" }
        }
      />
      <div className={`mt-3 rounded-xl p-3.5 ${h.cancelada ? "bg-slate-50" : "bg-marca-50"}`}>
        <p className={`text-lg font-semibold ${h.cancelada ? "text-slate-500 line-through" : "text-slate-900"}`}>
          {formatearFechaLarga(fechaEnChile(h.inicio), hoy)}, {horaEnChile(h.inicio)}
        </p>
        {h.motivo && <p className="text-sm text-slate-600">{h.motivo}</p>}
        {h.lugar && <p className="mt-0.5 text-sm text-slate-700">{h.lugar}</p>}
        <Telefono numero={h.telefono} />
      </div>
      {h.mensaje && (
        <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
          <span className="font-semibold">Mensaje de la consulta:</span> {h.mensaje}
        </p>
      )}
    </li>
  );
}

function TarjetaControl({ c, hoy }: { c: Control; hoy: string }) {
  return (
    <li className="rounded-2xl border border-slate-200 bg-superficie p-4 shadow-sm">
      <Encabezado medico={c.medico_nombre} especialidad={c.especialidad} consulta={c.consulta_nombre} />
      <div className="mt-3 rounded-xl bg-amber-50 p-3.5 text-amber-900">
        {c.cita_inicio ? (
          <p className="font-semibold">
            Con hora: {formatearFechaLarga(fechaEnChile(c.cita_inicio), hoy)}, {horaEnChile(c.cita_inicio)}
          </p>
        ) : (
          <>
            <p className="font-semibold">Aproximadamente el {formatearDiaMes(c.fecha_objetivo, hoy)}</p>
            <p className="text-sm">Aún no tienes hora: comunícate con la consulta para reservarla.</p>
          </>
        )}
        {c.examenes && (
          <p className="mt-2 text-sm">
            <span className="font-semibold">Antes del control, hazte estos exámenes:</span> {c.examenes}
          </p>
        )}
      </div>
      {!c.cita_inicio && <Telefono numero={c.telefono} />}
    </li>
  );
}

function TarjetaSolicitud({ s }: { s: Solicitud }) {
  const estado =
    s.estado !== "aceptada"
      ? ESTADOS_SOLICITUD[s.estado]
      : !s.cita_id || s.cita_estado === "cancelada"
        ? { texto: "Hora anulada", clases: "bg-red-50 text-red-700" }
        : { texto: "Hora pasada", clases: "bg-slate-100 text-slate-600" };
  return (
    <li className="rounded-2xl border border-slate-200 bg-superficie p-4 shadow-sm">
      <Encabezado
        medico={s.medico_nombre}
        especialidad={s.especialidad}
        consulta={s.consulta_nombre}
        insignia={estado}
      />
      <p className="mt-3 text-sm text-slate-600">
        <span className="font-medium text-slate-800">{s.motivo}</span> · {describirPreferencia(s.dias, s.franja)}
      </p>
      {s.respuesta && (
        <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
          <span className="font-semibold">Mensaje de la consulta:</span> {s.respuesta}
        </p>
      )}
      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500">
        <span>Pedida el {formatearFecha(fechaEnChile(s.created_at))}</span>
        {s.estado === "pendiente" && (
          <BotonConfirmar accion={cancelarSolicitud.bind(null, s.id)} pregunta="¿Cancelar esta solicitud de hora?">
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

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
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
  const [solicitudes, citas, controles] = await Promise.all([
    supabase.rpc("mis_solicitudes"),
    supabase.rpc("mis_citas"),
    supabase.rpc("mis_controles"),
  ]);
  if (solicitudes.error || citas.error || controles.error) {
    return <p className="py-10 text-center text-red-700">No se pudieron cargar tus horas. Intenta de nuevo.</p>;
  }

  const hoy = hoyEnChile();
  const ahora = new Date().toISOString();
  const mensajes = new Map(
    (solicitudes.data ?? []).filter((s) => s.cita_id && s.respuesta).map((s) => [s.cita_id, s.respuesta]),
  );

  // Horas futuras: las de las fichas unidas a la cuenta y las aceptadas desde el portal (sin repetir).
  const horas = new Map<string, Hora>();
  for (const c of citas.data ?? []) {
    if (c.inicio < ahora || (c.estado !== "agendada" && c.estado !== "confirmada" && c.estado !== "cancelada")) continue;
    horas.set(c.cita_id, {
      citaId: c.cita_id,
      inicio: c.inicio,
      cancelada: c.estado === "cancelada",
      medico: c.medico_nombre,
      especialidad: c.especialidad,
      consulta: c.consulta_nombre,
      lugar: [c.direccion, c.comuna].filter(Boolean).join(", "),
      telefono: c.telefono,
      motivo: c.motivo,
      mensaje: mensajes.get(c.cita_id) ?? null,
    });
  }
  for (const s of solicitudes.data ?? []) {
    if (s.estado !== "aceptada" || !s.cita_id || !s.cita_inicio || s.cita_inicio < ahora || horas.has(s.cita_id)) continue;
    horas.set(s.cita_id, {
      citaId: s.cita_id,
      inicio: s.cita_inicio,
      cancelada: s.cita_estado === "cancelada",
      medico: s.medico_nombre,
      especialidad: s.especialidad,
      consulta: s.consulta_nombre,
      lugar: [s.direccion, s.comuna].filter(Boolean).join(", "),
      telefono: s.telefono,
      motivo: s.motivo,
      mensaje: s.respuesta,
    });
  }
  const proximas = [...horas.values()].sort((a, b) => a.inicio.localeCompare(b.inicio));
  const pendientes = (solicitudes.data ?? []).filter((s) => s.estado === "pendiente");
  const historial = (solicitudes.data ?? []).filter(
    (s) => s.estado !== "pendiente" && !(s.cita_id && horas.has(s.cita_id)),
  );
  // Un control con hora ya aparece arriba como hora; aquí se muestran sus exámenes igual.
  const listaControles = controles.data ?? [];
  const vacio = !proximas.length && !pendientes.length && !historial.length && !listaControles.length;

  return (
    <>
      {enviada === "1" && (
        <Aviso tipo="ok">
          <p className="font-semibold">Solicitud enviada</p>
          <p className="mt-1">La consulta revisará tu solicitud y te asignará día y hora. Te avisaremos por correo.</p>
        </Aviso>
      )}

      {vacio ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-superficie px-6 py-12 text-center">
          <p className="font-semibold text-slate-900">Aún no tienes horas</p>
          <p className="mt-1 text-sm text-slate-500">Busca a tu médico y pídele hora en pocos pasos.</p>
          <Link transitionTypes={ADELANTE} href="/portal" className={`${clasesBoton} mt-4`}>
            Buscar médico
          </Link>
        </div>
      ) : (
        <>
          {proximas.length > 0 && (
            <Seccion titulo="Próximas horas">
              {proximas.map((h) => (
                <TarjetaHora key={h.citaId} h={h} hoy={hoy} />
              ))}
            </Seccion>
          )}
          {listaControles.length > 0 && (
            <Seccion titulo={listaControles.length === 1 ? "Próximo control" : "Próximos controles"}>
              {listaControles.map((c) => (
                <TarjetaControl key={c.control_id} c={c} hoy={hoy} />
              ))}
            </Seccion>
          )}
          {pendientes.length > 0 && (
            <Seccion titulo="Esperando respuesta">
              {pendientes.map((s) => (
                <TarjetaSolicitud key={s.id} s={s} />
              ))}
            </Seccion>
          )}
          {historial.length > 0 && (
            <Seccion titulo="Historial">
              {historial.map((s) => (
                <TarjetaSolicitud key={s.id} s={s} />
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
      <div className="escalonado mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Mis horas</h1>
          <p className="text-sm text-slate-500">Tus horas, tus próximos controles y tus solicitudes.</p>
        </div>
        <Suspense fallback={<Cargando />}>
          <ListaHoras searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
