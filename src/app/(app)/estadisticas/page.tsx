import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { GraficoBarras } from "@/components/grafico-barras";
import { TransicionPagina } from "@/components/transicion";
import { Cargando, Tarjeta } from "@/components/ui";
import { etiquetaMes, leerEstadisticas, nombreMesCompleto, tasaInasistencia } from "@/lib/estadisticas";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Estadísticas" };

function Indicador({
  titulo,
  valor,
  detalle,
  href,
  alerta = false,
}: {
  titulo: string;
  valor: ReactNode;
  detalle: ReactNode;
  href?: string;
  alerta?: boolean;
}) {
  const cuerpo = (
    <>
      <p className="text-sm font-medium text-slate-600">{titulo}</p>
      <p className={`mt-1 text-3xl font-bold tracking-tight tabular-nums ${alerta ? "text-red-700" : "text-slate-900"}`}>
        {valor}
      </p>
      <p className="mt-1 text-sm text-slate-500">{detalle}</p>
    </>
  );
  const clases = "block rounded-2xl border border-slate-200 bg-superficie p-4 shadow-sm";
  return href ? (
    <Link href={href} className={`${clases} transition hover:border-marca-200`}>
      {cuerpo}
    </Link>
  ) : (
    <div className={clases}>{cuerpo}</div>
  );
}

/** Lista con barras horizontales (una sola serie: el valor va escrito al lado). */
function Barras({ filas, total }: { filas: { nombre: string; valor: number }[]; total: number }) {
  const maximo = Math.max(...filas.map((f) => f.valor), 1);
  return (
    <ul className="space-y-2.5">
      {filas.map((f) => (
        <li key={f.nombre} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm">
          <span className="truncate font-medium text-slate-800" title={f.nombre}>
            {f.nombre}
          </span>
          <span className="tabular-nums text-slate-600">
            <span className="font-semibold text-slate-900">{f.valor}</span>
            {total > 0 && ` · ${Math.round((f.valor / total) * 100)}%`}
          </span>
          <span className="col-span-2 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <span
              className="block h-full rounded-full"
              style={{ width: `${(f.valor / maximo) * 100}%`, background: "var(--color-grafico)" }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

async function Contenido() {
  await obtenerSesionMedico();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("estadisticas_consulta");
  if (error) return <p className="py-10 text-center text-red-700">No se pudieron calcular las estadísticas. Intenta de nuevo.</p>;
  const e = leerEstadisticas(data);
  const meses = e.por_mes;
  const actual = meses.at(-1);
  const anterior = meses.at(-2);
  const inasistencia = tasaInasistencia(meses);
  const sinMarcar = meses.slice(0, -1).reduce((s, m) => s + m.sin_cerrar, 0);
  const etiquetas = meses.map((m) => etiquetaMes(m.mes));
  const nombres = meses.map((m) => nombreMesCompleto(m.mes));
  const totalAtendidas = meses.reduce((s, m) => s + m.atendidas, 0);
  const totalNuevos = meses.reduce((s, m) => s + m.nuevos, 0);
  const pctConfirmadas = e.avisos_cita_90 ? Math.round((e.confirmadas_por_correo_90 / e.avisos_cita_90) * 100) : null;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
        <Indicador
          titulo="Atenciones este mes"
          valor={actual?.atendidas ?? 0}
          detalle={`${anterior?.atendidas ?? 0} el mes pasado`}
        />
        <Indicador
          titulo="Pacientes nuevos este mes"
          valor={actual?.nuevos ?? 0}
          detalle={`${e.pacientes} pacientes en total`}
        />
        <Indicador
          titulo="Inasistencia"
          valor={inasistencia === null ? "—" : `${inasistencia}%`}
          detalle={inasistencia === null ? "Aún sin citas cerradas" : "Últimos 3 meses"}
        />
        <Indicador
          titulo="Controles atrasados"
          valor={e.controles_atrasados}
          detalle={`${e.controles_proximos} en los próximos 30 días`}
          href="/controles"
          alerta={e.controles_atrasados > 0}
        />
      </div>

      <Tarjeta titulo="Atenciones por mes">
        <GraficoBarras
          etiquetas={etiquetas}
          nombresLargos={nombres}
          descripcion={`Atenciones por mes en los últimos 12 meses: ${totalAtendidas} atendidas en total; este mes ${actual?.atendidas ?? 0} atendidas y ${actual?.no_asistio ?? 0} inasistencias.`}
          series={[
            { nombre: "Atendidas", color: "var(--color-grafico)", valores: meses.map((m) => m.atendidas) },
            { nombre: "No asistió", color: "var(--color-cita-naranjo)", valores: meses.map((m) => m.no_asistio) },
          ]}
        />
        {sinMarcar > 0 && (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Hay {sinMarcar === 1 ? "1 cita pasada" : `${sinMarcar} citas pasadas`} sin marcar como atendida o «no asistió»:
            no se cuentan aquí. Márcalas desde la agenda.
          </p>
        )}
      </Tarjeta>

      <div className="space-y-3 sm:space-y-4 @3xl:grid @3xl:grid-cols-2 @3xl:items-start @3xl:gap-5 @3xl:space-y-0">
        <Tarjeta titulo="Pacientes nuevos por mes">
          <GraficoBarras
            etiquetas={etiquetas}
            nombresLargos={nombres}
            descripcion={`Pacientes nuevos por mes: ${totalNuevos} en los últimos 12 meses.`}
            series={[{ nombre: "Pacientes nuevos", color: "var(--color-grafico)", valores: meses.map((m) => m.nuevos) }]}
          />
        </Tarjeta>

        <Tarjeta titulo="Recordatorios de citas">
          <p className="text-sm text-slate-600">Últimos 90 días</p>
          <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
            {pctConfirmadas === null ? "—" : `${pctConfirmadas}%`}
          </p>
          <p className="text-sm text-slate-600">
            {e.avisos_cita_90
              ? `confirmó desde el correo (${e.confirmadas_por_correo_90} de ${e.avisos_cita_90} recordatorios)`
              : "Aún no se envían recordatorios de citas."}
          </p>
          <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-600">
            <span className="font-semibold text-slate-900">{e.citas_proxima_semana}</span>{" "}
            {e.citas_proxima_semana === 1 ? "cita agendada" : "citas agendadas"} para los próximos 7 días.
          </p>
        </Tarjeta>

        <Tarjeta titulo="Previsión de tus pacientes">
          {e.prevision.length ? (
            <Barras filas={e.prevision.map((p) => ({ nombre: p.prevision, valor: p.cantidad }))} total={e.pacientes} />
          ) : (
            <p className="text-sm text-slate-500">Aún no hay pacientes.</p>
          )}
        </Tarjeta>

        <Tarjeta titulo="Diagnósticos más frecuentes">
          {e.diagnosticos.length ? (
            <>
              <Barras filas={e.diagnosticos.map((d) => ({ nombre: d.diagnostico, valor: d.pacientes }))} total={0} />
              <p className="mt-3 text-xs text-slate-500">Pacientes por diagnóstico, según la evolución de cada atención.</p>
            </>
          ) : (
            <p className="text-sm text-slate-500">Aparecerán cuando registres el diagnóstico en la evolución de tus pacientes.</p>
          )}
        </Tarjeta>
      </div>
    </>
  );
}

export default function PaginaEstadisticas() {
  return (
    <TransicionPagina>
      <div className="escalonado space-y-3 sm:space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Estadísticas</h1>
          <p className="text-sm text-slate-500">Tu consulta en los últimos 12 meses.</p>
        </div>
        <Suspense fallback={<Cargando />}>
          <Contenido />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
