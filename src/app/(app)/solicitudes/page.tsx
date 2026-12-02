import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ADELANTE, TransicionPagina } from "@/components/transicion";
import { Aviso, Cargando } from "@/components/ui";
import { esFecha, fechaEnChile, formatearFecha, formatearFechaHora, horaEnChile } from "@/lib/fechas";
import { ESTADOS_SOLICITUD, describirPreferencia } from "@/lib/portal";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Solicitudes" };

const ESTADOS_RESPONDIDA = {
  ...ESTADOS_SOLICITUD,
  aceptada: { texto: "Agendada", clases: "bg-emerald-50 text-emerald-700" },
  rechazada: { texto: "Rechazada", clases: "bg-slate-100 text-slate-600" },
  cancelada: { texto: "Cancelada por el paciente", clases: "bg-slate-100 text-slate-600" },
};

async function Lista({ searchParams }: { searchParams: PageProps<"/solicitudes">["searchParams"] }) {
  await obtenerSesion();
  const { listo, dia } = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("solicitudes")
    .select(
      "id, created_at, estado, motivo, dias, franja, respondida_at, cuenta:cuentas_paciente(nombres, apellidos), cita:citas(id, inicio)",
    )
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) {
    return <p className="py-10 text-center text-red-700">No se pudo cargar la lista. Intenta de nuevo.</p>;
  }

  const pendientes = (data ?? []).filter((s) => s.estado === "pendiente").reverse();
  const respondidas = (data ?? []).filter((s) => s.estado !== "pendiente").slice(0, 20);

  return (
    <>
      {listo === "aceptada" && (
        <Aviso tipo="ok">
          Hora agendada y avisada al paciente.{" "}
          {typeof dia === "string" && esFecha(dia) && (
            <Link
              transitionTypes={ADELANTE}
              href={`/agenda?vista=dia&dia=${dia}`}
              className="font-semibold underline underline-offset-2"
            >
              Ver en la agenda
            </Link>
          )}
        </Aviso>
      )}
      {listo === "rechazada" && <Aviso tipo="ok">Solicitud rechazada. Le avisamos al paciente.</Aviso>}

      <div
        className={
          respondidas.length
            ? "space-y-3 sm:space-y-4 @3xl:grid @3xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] @3xl:items-start @3xl:gap-6 @3xl:space-y-0"
            : "@3xl:max-w-3xl"
        }
      >
      <section className="space-y-2" aria-labelledby="pendientes">
        <h2 id="pendientes" className="flex items-baseline justify-between px-1">
          <span className="text-base font-semibold text-slate-900">Por responder</span>
          <span className="text-sm text-slate-500">{pendientes.length}</span>
        </h2>
        {pendientes.length ? (
          <ul className="escalonado divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
            {pendientes.map((s) => (
              <li key={s.id}>
                <Link
                  transitionTypes={ADELANTE}
                  href={`/solicitudes/${s.id}`}
                  className="flex items-center gap-3 px-3.5 py-3 hover:bg-slate-50 active:bg-slate-100"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-slate-900">
                      {s.cuenta ? `${s.cuenta.nombres} ${s.cuenta.apellidos}` : "Paciente"}
                    </span>
                    <span className="block truncate text-sm text-slate-700">{s.motivo}</span>
                    <span className="block text-sm text-slate-500">
                      {describirPreferencia(s.dias, s.franja)} · pedida el {formatearFechaHora(s.created_at)}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-lg bg-marca-50 px-3 py-2 text-sm font-semibold text-marca-700">
                    Responder
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-superficie px-6 py-10 text-center">
            <p className="font-semibold text-slate-900">No hay solicitudes por responder</p>
            <p className="mt-1 text-sm text-slate-500">
              Cuando un paciente te pida hora desde el buscador, aparecerá aquí.
            </p>
          </div>
        )}
      </section>

      {respondidas.length > 0 && (
        <section className="space-y-2" aria-labelledby="respondidas">
          <h2 id="respondidas" className="px-1 text-base font-semibold text-slate-900">
            Respondidas
          </h2>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
            {respondidas.map((s) => {
              const estado = ESTADOS_RESPONDIDA[s.estado];
              return (
                <li key={s.id}>
                  <Link
                    transitionTypes={ADELANTE}
                    href={s.cita ? `/agenda/${s.cita.id}` : `/solicitudes/${s.id}`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-slate-900">
                        {s.cuenta ? `${s.cuenta.nombres} ${s.cuenta.apellidos}` : "Paciente"}
                      </span>
                      <span className="block truncate text-sm text-slate-500">
                        {s.cita
                          ? `${formatearFecha(fechaEnChile(s.cita.inicio))}, ${horaEnChile(s.cita.inicio)}`
                          : s.motivo}
                      </span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${estado.clases}`}>
                      {estado.texto}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      </div>
    </>
  );
}

export default function PaginaSolicitudes({ searchParams }: PageProps<"/solicitudes">) {
  return (
    <TransicionPagina>
      <div className="escalonado space-y-3 sm:space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Solicitudes de hora</h1>
          <p className="text-sm text-slate-500">Pacientes que te pidieron hora desde el buscador.</p>
        </div>
        <Suspense fallback={<Cargando />}>
          <Lista searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
