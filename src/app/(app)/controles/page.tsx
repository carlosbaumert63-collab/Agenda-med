import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando } from "@/components/ui";
import { diasEntre, fechaEnChile, formatearFecha, horaEnChile, hoyEnChile } from "@/lib/fechas";
import { leerItems } from "@/lib/medicamentos";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { ADELANTE, TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Controles" };

function etiquetaPlazo(fecha: string, hoy: string) {
  const dias = diasEntre(hoy, fecha);
  if (dias < 0) return { texto: `Atrasado ${-dias} ${dias === -1 ? "día" : "días"}`, clases: "bg-red-50 text-red-700" };
  if (dias === 0) return { texto: "Hoy", clases: "bg-amber-50 text-amber-800" };
  if (dias <= 30) return { texto: `En ${dias} ${dias === 1 ? "día" : "días"}`, clases: "bg-amber-50 text-amber-800" };
  return { texto: `En ${Math.round(dias / 30)} ${Math.round(dias / 30) === 1 ? "mes" : "meses"}`, clases: "bg-slate-100 text-slate-600" };
}

async function RecetasPorVencer({ hoy, className = "" }: { hoy: string; className?: string }) {
  const supabase = await createClient();
  const { data: recetas } = await supabase.rpc("recetas_por_vencer", { p_dias: 30 });
  if (!recetas?.length) return null;
  return (
    <section className={`space-y-2 ${className}`} aria-labelledby="recetas-por-vencer">
      <h2 id="recetas-por-vencer" className="flex items-baseline justify-between px-1">
        <span className="text-base font-semibold text-slate-900">Recetas por vencer</span>
        <span className="text-sm text-slate-500">{recetas.length}</span>
      </h2>
      <ul className="escalonado divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
        {recetas.map((r) => {
          const dias = diasEntre(hoy, r.vence_el);
          const etiqueta =
            dias < 0
              ? { texto: `Venció hace ${-dias} ${dias === -1 ? "día" : "días"}`, clases: "bg-red-50 text-red-700" }
              : dias === 0
                ? { texto: "Vence hoy", clases: "bg-red-50 text-red-700" }
                : { texto: `Vence en ${dias} ${dias === 1 ? "día" : "días"}`, clases: "bg-amber-50 text-amber-800" };
          return (
            <li key={r.receta_id} className="flex items-center gap-3 px-3.5 py-3">
              <Link transitionTypes={ADELANTE} href={`/recetas/${r.receta_id}`} className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-slate-900">{r.paciente_nombre}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${etiqueta.clases}`}>{etiqueta.texto}</span>
                  {formatearFecha(r.vence_el)}
                </span>
                <span className="mt-1 block truncate text-sm text-slate-500">
                  {leerItems(r.medicamentos)
                    .map((i) => i.medicamento)
                    .join(" · ")}
                </span>
              </Link>
              <Link
                transitionTypes={ADELANTE}
                href={`/pacientes/${r.paciente_id}/recetas/nueva?desde=${r.receta_id}`}
                className="shrink-0 rounded-lg bg-marca-50 px-3 py-2 text-sm font-semibold text-marca-700 hover:bg-marca-100"
              >
                Renovar
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

async function ListaControles() {
  const sesion = await obtenerSesion();
  const hoy = hoyEnChile();
  const supabase = await createClient();
  const { data: controles, error } = await supabase
    .from("controles")
    .select(
      "id, fecha_objetivo, examenes, estado, paciente:pacientes(id, nombres, apellidos, email, acepta_recordatorios), cita:citas(id, inicio)",
    )
    .in("estado", ["pendiente", "agendado"])
    .order("fecha_objetivo")
    .limit(300);
  const recetas = sesion.esMedico ? <RecetasPorVencer hoy={hoy} className="order-1" /> : null;

  if (error) {
    return <p className="py-10 text-center text-red-700">No se pudo cargar la lista. Intenta de nuevo.</p>;
  }

  const porAgendar = (controles ?? []).filter((c) => c.estado === "pendiente" || !c.cita);
  const agendados = (controles ?? []).filter((c) => c.estado === "agendado" && c.cita);

  if (!porAgendar.length && !agendados.length) {
    return (
      <>
        {recetas}
        <div className="rounded-2xl border border-dashed border-slate-300 bg-superficie px-6 py-12 text-center">
          <p className="font-semibold text-slate-900">No hay controles pendientes</p>
          <p className="mt-1 text-sm text-slate-500">
            Indica el próximo control desde la ficha de cada paciente (por ejemplo, «en 3 meses»).
          </p>
        </div>
      </>
    );
  }

  // Celular: recetas, por agendar y agendados, uno bajo otro.
  // Computador: «Por agendar» a la izquierda; recetas y agendados a la derecha.
  return (
    <div className="flex flex-col gap-3 sm:gap-4 @3xl:grid @3xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] @3xl:items-start @3xl:gap-6">
      <section className="order-2 space-y-2 @3xl:col-start-1 @3xl:row-start-1" aria-labelledby="por-agendar">
        <h2 id="por-agendar" className="flex items-baseline justify-between px-1">
          <span className="text-base font-semibold text-slate-900">Por agendar hora</span>
          <span className="text-sm text-slate-500">{porAgendar.length}</span>
        </h2>
        {porAgendar.length ? (
          <ul className="escalonado divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
            {porAgendar.map((c) => {
              const plazo = etiquetaPlazo(c.fecha_objetivo, hoy);
              const p = c.paciente;
              if (!p) return null;
              const fechaCita = c.fecha_objetivo > hoy ? c.fecha_objetivo : hoy;
              return (
                <li key={c.id} className="flex items-center gap-3 px-3.5 py-3">
                  <Link transitionTypes={ADELANTE} href={`/pacientes/${p.id}#proximo-control`} className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold text-slate-900">
                        {p.nombres} {p.apellidos}
                      </span>
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${plazo.clases}`}>{plazo.texto}</span>
                      aprox. {formatearFecha(c.fecha_objetivo)}
                      {!(p.acepta_recordatorios && p.email) && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">sin correo</span>
                      )}
                    </span>
                    {c.examenes && <span className="mt-1 block truncate text-sm text-slate-500">{c.examenes}</span>}
                  </Link>
                  <Link transitionTypes={ADELANTE}
                    href={`/agenda/nueva?paciente=${p.id}&control=${c.id}&fecha=${fechaCita}`}
                    className="shrink-0 rounded-lg bg-marca-50 px-3 py-2 text-sm font-semibold text-marca-700 hover:bg-marca-100"
                  >
                    Agendar
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-superficie px-4 py-6 text-center text-sm text-slate-500">
            Todos los controles tienen hora agendada.
          </p>
        )}
      </section>

      <div className="contents @3xl:col-start-2 @3xl:row-start-1 @3xl:block @3xl:space-y-6">
      {recetas}
      {agendados.length > 0 && (
        <section className="order-3 space-y-2" aria-labelledby="agendados">
          <h2 id="agendados" className="flex items-baseline justify-between px-1">
            <span className="text-base font-semibold text-slate-900">Con hora agendada</span>
            <span className="text-sm text-slate-500">{agendados.length}</span>
          </h2>
          <ul className="escalonado divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
            {agendados.map((c) => {
              const p = c.paciente;
              if (!p || !c.cita) return null;
              return (
                <li key={c.id}>
                  <Link transitionTypes={ADELANTE}
                    href={`/agenda/${c.cita.id}`}
                    className="flex items-center gap-3 px-3.5 py-3 hover:bg-slate-50 active:bg-slate-100"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-slate-900">
                        {p.nombres} {p.apellidos}
                      </span>
                      <span className="block text-sm text-slate-500">
                        {formatearFecha(fechaEnChile(c.cita.inicio))}, {horaEnChile(c.cita.inicio)}
                        {c.examenes && ` · ${c.examenes}`}
                      </span>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ›
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      </div>
    </div>
  );
}

export default function PaginaControles() {
  return (
    <TransicionPagina>
      <div className="escalonado space-y-3 sm:space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Controles</h1>
          <p className="text-sm text-slate-500">Pacientes que deben volver, si ya tienen hora y recetas crónicas por vencer.</p>
        </div>
        <Suspense fallback={<Cargando />}>
          <ListaControles />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
