import Link from "next/link";
import { clasesBotonSecundario } from "@/components/ui";
import { ESTADOS_ACTIVOS, ESTADOS_CITA, type EstadoCita, type VistaAgenda } from "@/lib/agenda";
import {
  cuadriculaMes,
  fechaEnChile,
  formatearFechaLarga,
  horaEnChile,
  horaFin,
  inicioSemana,
  momentoChile,
  nombreMes,
  partesDia,
  sumarDias,
} from "@/lib/fechas";
import { createClient } from "@/lib/supabase/server";
import { ADELANTE } from "@/components/transicion";

export function urlAgenda(vista: VistaAgenda, dia: string) {
  return `/agenda?vista=${vista}&dia=${dia}`;
}

type CitaLista = {
  id: string;
  inicio: string;
  duracion_min: number;
  motivo: string | null;
  estado: EstadoCita;
  paciente: { nombres: string; apellidos: string } | null;
  controles: { id: string }[];
};

const SELECT_CITA = "id, inicio, duracion_min, motivo, estado, paciente:pacientes(nombres, apellidos), controles(id)";

async function conteoPorDia(desde: string, hasta: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("citas_por_dia", { p_desde: desde, p_hasta: hasta });
  return new Map((data ?? []).map((d) => [d.dia, d.cantidad]));
}

function FilaCita({ c, compacta = false }: { c: CitaLista; compacta?: boolean }) {
  const inactiva = !ESTADOS_ACTIVOS.includes(c.estado);
  const estado = ESTADOS_CITA[c.estado];
  const esControl = c.controles.length > 0;
  return (
    <li>
      <Link transitionTypes={ADELANTE}
        href={`/agenda/${c.id}`}
        className={`flex items-center gap-3 px-4 ${compacta ? "py-2.5" : "py-3.5"} transition hover:bg-slate-50 active:bg-slate-100 ${
          inactiva ? "opacity-60" : ""
        }`}
      >
        <span className="w-14 shrink-0 text-center">
          <span className="block font-semibold tabular-nums text-slate-900">{horaEnChile(c.inicio)}</span>
          {!compacta && (
            <span className="block text-xs tabular-nums text-slate-500">{horaFin(c.inicio, c.duracion_min)}</span>
          )}
        </span>
        <span className="min-w-0 flex-1 border-l border-slate-200 pl-3">
          <span className={`block truncate font-semibold text-slate-900 ${inactiva ? "line-through" : ""}`}>
            {c.paciente ? `${c.paciente.nombres} ${c.paciente.apellidos}` : "Paciente"}
          </span>
          <span className="flex items-center gap-1.5 truncate text-sm text-slate-500">
            {esControl && (
              <span className="rounded bg-marca-50 px-1.5 text-xs font-semibold text-marca-700">Control</span>
            )}
            {!(esControl && c.motivo?.trim().toLowerCase() === "control") && c.motivo}
          </span>
        </span>
        {c.estado !== "agendada" && (
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${estado.clases}`}>{estado.texto}</span>
        )}
      </Link>
    </li>
  );
}

/** Vista Día: tira de la semana + citas del día. */
export async function VistaDia({ fecha, hoy }: { fecha: string; hoy: string }) {
  const lunes = inicioSemana(fecha);
  const diasSemana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const supabase = await createClient();
  const [porDia, { data: citas, error }] = await Promise.all([
    conteoPorDia(lunes, sumarDias(lunes, 7)),
    supabase
      .from("citas")
      .select(SELECT_CITA)
      .gte("inicio", momentoChile(fecha))
      .lt("inicio", momentoChile(sumarDias(fecha, 1)))
      .order("inicio"),
  ]);
  const activas = (citas ?? []).filter((c) => ESTADOS_ACTIVOS.includes(c.estado)).length;

  return (
    <>
      <ol className="grid grid-cols-7 gap-1 rounded-2xl border border-slate-200 bg-superficie p-2 shadow-sm">
        {diasSemana.map((d) => {
          const { dia: nombre, numero } = partesDia(d);
          const seleccionado = d === fecha;
          const cantidad = porDia.get(d) ?? 0;
          return (
            <li key={d}>
              <Link
                href={urlAgenda("dia", d)}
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
                <span className={`text-[11px] font-medium uppercase ${seleccionado ? "text-white/80" : "text-slate-500"}`}>
                  {nombre}
                </span>
                <span className="text-lg font-semibold leading-none">{numero}</span>
                <span
                  className={`mt-0.5 size-1.5 rounded-full ${cantidad ? (seleccionado ? "bg-white" : "bg-marca-500") : "bg-transparent"}`}
                />
              </Link>
            </li>
          );
        })}
      </ol>

      <section aria-labelledby="titulo-dia" className="space-y-2">
        <h2 id="titulo-dia" className="flex items-baseline justify-between px-1">
          <span className="text-base font-semibold text-slate-900">{formatearFechaLarga(fecha, hoy)}</span>
          <span className="text-sm text-slate-500">{activas === 1 ? "1 cita" : `${activas} citas`}</span>
        </h2>
        {error ? (
          <p className="py-10 text-center text-red-700">No se pudo cargar la agenda. Intenta de nuevo.</p>
        ) : !citas?.length ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-superficie px-6 py-10 text-center">
            <p className="font-semibold text-slate-900">No hay citas este día</p>
            <Link transitionTypes={ADELANTE} href={`/agenda/nueva?fecha=${fecha}`} className={`${clasesBotonSecundario} mt-4`}>
              Agendar una cita
            </Link>
          </div>
        ) : (
          <ul className="escalonado divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
            {citas.map((c) => (
              <FilaCita key={c.id} c={c} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/** Vista Semana: citas de lunes a domingo agrupadas por día. */
export async function VistaSemana({ fecha, hoy }: { fecha: string; hoy: string }) {
  const lunes = inicioSemana(fecha);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const supabase = await createClient();
  const { data: citas, error } = await supabase
    .from("citas")
    .select(SELECT_CITA)
    .gte("inicio", momentoChile(lunes))
    .lt("inicio", momentoChile(sumarDias(lunes, 7)))
    .order("inicio");
  if (error) return <p className="py-10 text-center text-red-700">No se pudo cargar la agenda. Intenta de nuevo.</p>;

  const porDia = new Map<string, CitaLista[]>();
  for (const c of citas ?? []) {
    const d = fechaEnChile(c.inicio);
    porDia.set(d, [...(porDia.get(d) ?? []), c]);
  }

  return (
    <div className="space-y-3">
      {dias.map((d) => {
        const lista = porDia.get(d) ?? [];
        const activas = lista.filter((c) => ESTADOS_ACTIVOS.includes(c.estado)).length;
        return (
          <section key={d} aria-label={formatearFechaLarga(d, hoy)}>
            <Link
              href={urlAgenda("dia", d)}
              className="mb-1.5 flex items-baseline justify-between px-1 hover:underline"
            >
              <span className={`text-sm font-semibold ${d === hoy ? "text-marca-700" : "text-slate-900"}`}>
                {formatearFechaLarga(d, hoy)}
                {d === hoy && " · hoy"}
              </span>
              <span className="text-xs text-slate-500">{activas ? `${activas} ${activas === 1 ? "cita" : "citas"}` : ""}</span>
            </Link>
            {lista.length ? (
              <ul className="escalonado divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
                {lista.map((c) => (
                  <FilaCita key={c.id} c={c} compacta />
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-200 px-4 py-2.5 text-sm text-slate-400">Sin citas</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

const DIAS_CABECERA = ["L", "M", "M", "J", "V", "S", "D"];

/** Vista Mes: calendario con la cantidad de citas de cada día. */
export async function VistaMes({ fecha, hoy }: { fecha: string; hoy: string }) {
  const semanas = cuadriculaMes(fecha);
  const desde = semanas[0][0];
  const hasta = sumarDias(semanas.at(-1)![6], 1);
  const porDia = await conteoPorDia(desde, hasta);
  const mes = fecha.slice(0, 7);
  const total = [...porDia.entries()].filter(([d]) => d.startsWith(mes)).reduce((s, [, n]) => s + n, 0);

  return (
    <section aria-label={`Calendario de ${nombreMes(fecha)}`} className="space-y-2">
      <div className="rounded-2xl border border-slate-200 bg-superficie p-2 shadow-sm">
        <div className="grid grid-cols-7 pb-1 text-center text-xs font-semibold text-slate-500" aria-hidden="true">
          {DIAS_CABECERA.map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {semanas.flat().map((d) => {
            const cantidad = porDia.get(d) ?? 0;
            const delMes = d.startsWith(mes);
            const esHoy = d === hoy;
            return (
              <Link
                key={d}
                href={urlAgenda("dia", d)}
                aria-label={`${formatearFechaLarga(d, hoy)}: ${cantidad} citas`}
                className={`flex min-h-14 flex-col items-center justify-between rounded-lg py-1.5 transition hover:bg-slate-100 ${
                  esHoy ? "bg-marca-50 ring-1 ring-marca-500" : ""
                } ${delMes ? "" : "opacity-40"}`}
              >
                <span className={`text-sm ${esHoy ? "font-bold text-marca-700" : "font-medium text-slate-800"}`}>
                  {Number(d.slice(8))}
                </span>
                {cantidad > 0 && (
                  <span className="min-w-6 rounded-full bg-marca-600 px-1.5 text-center text-xs font-semibold leading-5 text-white">
                    {cantidad}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
      <p className="px-1 text-sm text-slate-500">
        {total === 1 ? "1 cita" : `${total} citas`} en {nombreMes(fecha).toLowerCase()}. Toca un día para ver el detalle.
      </p>
    </section>
  );
}

/** Vista Año: 12 calendarios pequeños; los días con citas se marcan según cuántas hay. */
export async function VistaAnio({ fecha, hoy }: { fecha: string; hoy: string }) {
  const anio = fecha.slice(0, 4);
  const porDia = await conteoPorDia(`${anio}-01-01`, `${Number(anio) + 1}-01-01`);
  const meses = Array.from({ length: 12 }, (_, i) => `${anio}-${String(i + 1).padStart(2, "0")}-01`);

  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
      {meses.map((m) => {
        const prefijo = m.slice(0, 7);
        const total = [...porDia.entries()].filter(([d]) => d.startsWith(prefijo)).reduce((s, [, n]) => s + n, 0);
        return (
          <Link
            key={m}
            href={urlAgenda("mes", m)}
            className="rounded-2xl border border-slate-200 bg-superficie p-2.5 shadow-sm transition hover:border-marca-200"
          >
            <span className="mb-1 flex items-baseline justify-between">
              <span className={`text-sm font-semibold ${hoy.startsWith(prefijo) ? "text-marca-700" : "text-slate-900"}`}>
                {nombreMes(m)}
              </span>
              <span className="text-xs text-slate-500">{total || ""}</span>
            </span>
            <span className="grid grid-cols-7 gap-px text-center text-[10px] leading-4">
              {cuadriculaMes(m)
                .flat()
                .map((d) => {
                  if (!d.startsWith(prefijo)) return <span key={d} />;
                  const n = porDia.get(d) ?? 0;
                  return (
                    <span
                      key={d}
                      className={`rounded-sm ${
                        n >= 5
                          ? "bg-marca-600 font-semibold text-white"
                          : n > 0
                            ? "bg-marca-100 font-semibold text-marca-800"
                            : "text-slate-500"
                      } ${d === hoy ? "ring-1 ring-marca-500" : ""}`}
                    >
                      {Number(d.slice(8))}
                    </span>
                  );
                })}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
