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

const DIAS_CABECERA = ["L", "M", "M", "J", "V", "S", "D"];

/** Cita compacta para las cuadrículas de semana y mes en computador. */
function CitaEnCuadricula({ c, variante = "semana" }: { c: CitaLista; variante?: "semana" | "mes" }) {
  const inactiva = !ESTADOS_ACTIVOS.includes(c.estado);
  const nombre = c.paciente ? `${c.paciente.nombres} ${c.paciente.apellidos}` : "Paciente";
  const borde =
    c.estado === "confirmada"
      ? "border-sky-500"
      : c.estado === "atendida"
        ? "border-emerald-500"
        : inactiva
          ? "border-slate-300"
          : "border-marca-500";
  return (
    <li>
      <Link
        transitionTypes={ADELANTE}
        href={`/agenda/${c.id}`}
        title={`${horaEnChile(c.inicio)} · ${nombre}${c.motivo ? ` · ${c.motivo}` : ""} · ${ESTADOS_CITA[c.estado].texto}`}
        className={`block rounded-md border-l-[3px] bg-slate-50 transition hover:bg-marca-50 ${borde} ${
          variante === "mes" ? "px-1.5 py-0.5" : "px-2 py-1.5"
        } ${inactiva ? "opacity-60" : ""}`}
      >
        {variante === "mes" ? (
          <span className="flex min-w-0 gap-1.5 text-xs leading-5">
            <span className="font-semibold tabular-nums text-slate-500">{horaEnChile(c.inicio)}</span>
            <span className={`truncate font-medium text-slate-900 ${inactiva ? "line-through" : ""}`}>{nombre}</span>
          </span>
        ) : (
          <>
            <span className="block text-xs font-semibold tabular-nums text-slate-500">
              {horaEnChile(c.inicio)}
              {c.controles.length > 0 && <span className="ml-1 text-marca-700">· Control</span>}
            </span>
            <span
              className={`line-clamp-2 text-[13px] font-semibold leading-snug text-slate-900 ${inactiva ? "line-through" : ""}`}
            >
              {nombre}
            </span>
            {c.motivo && <span className="block truncate text-xs text-slate-500">{c.motivo}</span>}
          </>
        )}
      </Link>
    </li>
  );
}

/** Calendario del mes al costado de la vista Día (solo computador). */
function MiniMes({
  fecha,
  hoy,
  semanas,
  porDia,
}: {
  fecha: string;
  hoy: string;
  semanas: string[][];
  porDia: Map<string, number>;
}) {
  const mes = fecha.slice(0, 7);
  return (
    <nav
      aria-label={`Calendario de ${nombreMes(fecha)}`}
      className="hidden rounded-2xl border border-slate-200 bg-superficie p-3 shadow-sm lg:sticky lg:top-8 lg:block"
    >
      <Link href={urlAgenda("mes", fecha)} className="mb-2 block px-1 text-sm font-semibold text-slate-900 hover:text-marca-700">
        {nombreMes(fecha)} {fecha.slice(0, 4)}
      </Link>
      <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-slate-400" aria-hidden="true">
        {DIAS_CABECERA.map((d, i) => (
          <span key={i} className="py-1">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {semanas.flat().map((d) => {
          const cantidad = porDia.get(d) ?? 0;
          const seleccionado = d === fecha;
          return (
            <Link
              key={d}
              href={urlAgenda("dia", d)}
              aria-current={seleccionado ? "date" : undefined}
              aria-label={`${formatearFechaLarga(d, hoy)}: ${cantidad} citas`}
              className={`flex aspect-square flex-col items-center justify-center rounded-lg text-sm tabular-nums transition ${
                seleccionado
                  ? "bg-marca-600 font-semibold text-white"
                  : d === hoy
                    ? "bg-marca-50 font-semibold text-marca-700 ring-1 ring-marca-200"
                    : "text-slate-700 hover:bg-slate-100"
              } ${d.startsWith(mes) || seleccionado ? "" : "opacity-40"}`}
            >
              {Number(d.slice(8))}
              <span
                className={`size-1 rounded-full ${cantidad ? (seleccionado ? "bg-white" : "bg-marca-500") : "bg-transparent"}`}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** Vista Día: tira de la semana (en computador, calendario del mes) + citas del día. */
export async function VistaDia({ fecha, hoy }: { fecha: string; hoy: string }) {
  const lunes = inicioSemana(fecha);
  const diasSemana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const semanas = cuadriculaMes(fecha);
  const supabase = await createClient();
  const [porDia, { data: citas, error }] = await Promise.all([
    // La cuadrícula del mes incluye siempre la semana del día elegido.
    conteoPorDia(semanas[0][0], sumarDias(semanas.at(-1)![6], 1)),
    supabase
      .from("citas")
      .select(SELECT_CITA)
      .gte("inicio", momentoChile(fecha))
      .lt("inicio", momentoChile(sumarDias(fecha, 1)))
      .order("inicio"),
  ]);
  const activas = (citas ?? []).filter((c) => ESTADOS_ACTIVOS.includes(c.estado)).length;

  return (
    <div className="space-y-3 sm:space-y-4 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
      <ol className="grid grid-cols-7 gap-1 rounded-2xl border border-slate-200 bg-superficie p-2 shadow-sm lg:hidden">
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

      <MiniMes fecha={fecha} hoy={hoy} semanas={semanas} porDia={porDia} />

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
    </div>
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
    <>
      {/* Computador: una columna por día. */}
      <div className="hidden grid-cols-7 gap-2 lg:grid">
        {dias.map((d) => {
          const lista = porDia.get(d) ?? [];
          const activas = lista.filter((c) => ESTADOS_ACTIVOS.includes(c.estado)).length;
          const { dia: nombre, numero } = partesDia(d);
          const esHoy = d === hoy;
          return (
            <section
              key={d}
              aria-label={formatearFechaLarga(d, hoy)}
              className={`flex min-h-72 min-w-0 flex-col overflow-hidden rounded-2xl border bg-superficie shadow-sm ${
                esHoy ? "border-marca-500" : "border-slate-200"
              }`}
            >
              <Link
                href={urlAgenda("dia", d)}
                className={`flex items-baseline justify-between gap-1 border-b px-2.5 py-2 transition hover:bg-slate-50 ${
                  esHoy ? "border-marca-200 bg-marca-50" : "border-slate-100"
                }`}
              >
                <span className="flex items-baseline gap-1.5">
                  <span className={`text-[11px] font-semibold uppercase ${esHoy ? "text-marca-700" : "text-slate-500"}`}>
                    {nombre}
                  </span>
                  <span className={`text-lg font-semibold leading-none ${esHoy ? "text-marca-700" : "text-slate-900"}`}>
                    {numero}
                  </span>
                </span>
                {activas > 0 && <span className="text-[11px] text-slate-500">{activas}</span>}
              </Link>
              {lista.length ? (
                <ul className="flex-1 space-y-1.5 p-1.5">
                  {lista.map((c) => (
                    <CitaEnCuadricula key={c.id} c={c} />
                  ))}
                </ul>
              ) : (
                <Link
                  transitionTypes={ADELANTE}
                  href={`/agenda/nueva?fecha=${d}`}
                  aria-label={`Agendar el ${formatearFechaLarga(d, hoy)}`}
                  className="group flex flex-1 items-center justify-center text-sm text-slate-400 transition hover:bg-slate-50 hover:text-marca-700"
                >
                  <span className="opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">+ Agendar</span>
                </Link>
              )}
            </section>
          );
        })}
      </div>

      {/* Celular y tablet: lista por día. */}
      <div className="space-y-3 lg:hidden">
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
    </>
  );
}

/** Vista Mes: calendario con la cantidad de citas de cada día (en computador, con las citas). */
export async function VistaMes({ fecha, hoy }: { fecha: string; hoy: string }) {
  const semanas = cuadriculaMes(fecha);
  const desde = semanas[0][0];
  const hasta = sumarDias(semanas.at(-1)![6], 1);
  const supabase = await createClient();
  const [porDia, { data: citas }] = await Promise.all([
    conteoPorDia(desde, hasta),
    supabase
      .from("citas")
      .select(SELECT_CITA)
      .in("estado", ESTADOS_ACTIVOS)
      .gte("inicio", momentoChile(desde))
      .lt("inicio", momentoChile(hasta))
      .order("inicio"),
  ]);
  const citasPorDia = new Map<string, CitaLista[]>();
  for (const c of citas ?? []) {
    const d = fechaEnChile(c.inicio);
    citasPorDia.set(d, [...(citasPorDia.get(d) ?? []), c]);
  }
  const mes = fecha.slice(0, 7);
  const total = [...porDia.entries()].filter(([d]) => d.startsWith(mes)).reduce((s, [, n]) => s + n, 0);
  const VISIBLES = 3;

  return (
    <section aria-label={`Calendario de ${nombreMes(fecha)}`} className="space-y-2">
      {/* Celular y tablet: cantidad de citas por día. */}
      <div className="rounded-2xl border border-slate-200 bg-superficie p-2 shadow-sm lg:hidden">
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

      {/* Computador: cada día muestra sus primeras citas. */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm lg:block">
        <div
          className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold uppercase tracking-wide text-slate-500"
          aria-hidden="true"
        >
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
            <span key={d} className="py-2">
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {semanas.flat().map((d, i) => {
            const lista = citasPorDia.get(d) ?? [];
            const delMes = d.startsWith(mes);
            const esHoy = d === hoy;
            const resto = lista.length - VISIBLES;
            return (
              <div
                key={d}
                className={`flex min-h-32 min-w-0 flex-col gap-1 border-slate-100 p-1.5 ${i % 7 ? "border-l" : ""} ${
                  i >= 7 ? "border-t" : ""
                } ${delMes ? "" : "bg-slate-50/60"}`}
              >
                <Link
                  href={urlAgenda("dia", d)}
                  aria-label={`${formatearFechaLarga(d, hoy)}: ${lista.length} citas`}
                  className={`flex size-7 items-center justify-center self-start rounded-full text-sm tabular-nums transition ${
                    esHoy
                      ? "bg-marca-600 font-semibold text-white"
                      : `hover:bg-slate-100 ${delMes ? "font-medium text-slate-800" : "text-slate-400"}`
                  }`}
                >
                  {Number(d.slice(8))}
                </Link>
                {lista.length > 0 && (
                  <ul className="space-y-1">
                    {lista.slice(0, VISIBLES).map((c) => (
                      <CitaEnCuadricula key={c.id} c={c} variante="mes" />
                    ))}
                  </ul>
                )}
                {resto > 0 && (
                  <Link
                    href={urlAgenda("dia", d)}
                    className="self-start rounded px-1.5 text-xs font-semibold text-marca-700 hover:bg-marca-50"
                  >
                    {resto === 1 ? "1 más" : `${resto} más`}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="px-1 text-sm text-slate-500">
        {total === 1 ? "1 cita" : `${total} citas`} en {nombreMes(fecha).toLowerCase()}.
        <span className="lg:hidden"> Toca un día para ver el detalle.</span>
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
    <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-3">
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
            <span className="grid grid-cols-7 gap-px text-center text-[10px] leading-4 lg:text-xs lg:leading-6">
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
