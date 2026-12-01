import Link from "next/link";
import { ADELANTE } from "@/components/transicion";
import { ESTADOS_ACTIVOS, ESTADOS_CITA, type EstadoCita } from "@/lib/agenda";
import { clasesColor, type Etiquetas } from "@/lib/colores";
import { formatearFechaLarga, horaEnChile, horaFin, partesDia } from "@/lib/fechas";
import { aHora, aMinutos, distribuir, rangoHoras, type Bloque } from "@/lib/horario";

export type CitaLista = {
  id: string;
  inicio: string;
  duracion_min: number;
  motivo: string | null;
  estado: EstadoCita;
  color: string | null;
  paciente: { nombres: string; apellidos: string } | null;
  controles: { id: string }[];
};

export const SELECT_CITA =
  "id, inicio, duracion_min, motivo, estado, color, paciente:pacientes(nombres, apellidos), controles(id)";

/** Alto de una hora en el horario (px). Una cita de 30 minutos mide 36 px. */
const PX_HORA = 72;
const PX_MIN = PX_HORA / 60;

const nombreDe = (c: CitaLista) => (c.paciente ? `${c.paciente.nombres} ${c.paciente.apellidos}` : "Paciente");

function aBloques(citas: CitaLista[]): Bloque[] {
  return citas.map((c) => ({ id: c.id, inicioMin: aMinutos(horaEnChile(c.inicio)), duracion: c.duracion_min }));
}

/** Etiqueta corta del estado (agendada no se marca: es lo normal). */
function MarcaEstado({ estado }: { estado: EstadoCita }) {
  if (estado === "agendada") return null;
  if (estado === "confirmada") {
    return (
      <span title="Confirmada" className="inline-flex items-center text-sky-700">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="size-3.5" aria-hidden="true">
          <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="sr-only">Confirmada</span>
      </span>
    );
  }
  return <span className="font-semibold text-slate-600">· {ESTADOS_CITA[estado].texto}</span>;
}

/** Una cita dibujada en su hora, del alto de su duración. */
function BloqueCita({
  c,
  desde,
  columna,
  columnas,
  etiquetas,
  angosto = false,
}: {
  c: CitaLista;
  desde: number;
  columna: number;
  columnas: number;
  etiquetas: Etiquetas;
  angosto?: boolean;
}) {
  const inicio = aMinutos(horaEnChile(c.inicio));
  const alto = Math.max(c.duracion_min * PX_MIN - 2, 18);
  const inactiva = !ESTADOS_ACTIVOS.includes(c.estado);
  const color = clasesColor(c.color);
  const etiqueta = c.color ? etiquetas[c.color as keyof Etiquetas] : undefined;
  const detalle = [etiqueta, c.motivo].filter(Boolean).join(" · ");
  const rango = `${horaEnChile(c.inicio)} – ${horaFin(c.inicio, c.duracion_min)}`;
  return (
    <Link
      transitionTypes={ADELANTE}
      href={`/agenda/${c.id}`}
      title={`${rango} · ${nombreDe(c)}${detalle ? ` · ${detalle}` : ""} · ${ESTADOS_CITA[c.estado].texto}`}
      style={{
        top: (inicio - desde * 60) * PX_MIN + 1,
        height: alto,
        left: `calc(${(columna / columnas) * 100}% + 2px)`,
        width: `calc(${100 / columnas}% - 4px)`,
      }}
      className={`absolute z-10 flex flex-col overflow-hidden rounded-lg border-l-4 bg-superficie text-xs leading-4 text-slate-900 shadow-sm ring-1 ring-slate-900/5 transition hover:z-20 hover:shadow-md focus-visible:z-20 ${color.borde} ${
        inactiva ? "opacity-55" : ""
      }`}
    >
      {alto < 30 ? (
        // 15-20 minutos: una línea.
        <span className={`flex h-full min-w-0 items-center gap-1.5 px-1.5 ${color.fondo}`}>
          <span className="shrink-0 font-semibold tabular-nums text-slate-600">{horaEnChile(c.inicio)}</span>
          <span className={`truncate font-semibold ${inactiva ? "line-through" : ""}`}>{nombreDe(c)}</span>
        </span>
      ) : alto < 56 ? (
        // 30-45 minutos: dos líneas.
        <span className={`flex h-full min-w-0 flex-col justify-center px-1.5 text-[12px] leading-[14px] ${color.fondo}`}>
          <span className="flex min-w-0 items-center gap-1">
            <span className="shrink-0 font-semibold tabular-nums text-slate-600">{angosto ? horaEnChile(c.inicio) : rango}</span>
            <MarcaEstado estado={c.estado} />
            {!angosto && (
              <span className={`ml-1 truncate font-semibold ${inactiva ? "line-through" : ""}`}>{nombreDe(c)}</span>
            )}
          </span>
          <span className={`truncate ${angosto ? `font-semibold ${inactiva ? "line-through" : ""}` : "text-slate-600"}`}>
            {angosto ? nombreDe(c) : detalle || ESTADOS_CITA[c.estado].texto}
          </span>
        </span>
      ) : (
        // 1 hora o más: tres líneas.
        <span className={`flex h-full min-w-0 flex-col px-1.5 py-1 ${color.fondo}`}>
          <span className="flex min-w-0 items-center gap-1 font-semibold tabular-nums text-slate-600">
            <span className="truncate">{angosto ? horaEnChile(c.inicio) : rango}</span>
            <MarcaEstado estado={c.estado} />
          </span>
          <span className={`truncate text-[13px] font-semibold ${inactiva ? "line-through" : ""}`}>{nombreDe(c)}</span>
          {detalle && <span className="truncate text-slate-600">{detalle}</span>}
        </span>
      )}
    </Link>
  );
}

/** Columna de un día: líneas de cada hora, huecos para agendar y las citas. */
function ColumnaDia({
  fecha,
  hoy,
  citas,
  desde,
  hasta,
  etiquetas,
  angosto = false,
}: {
  fecha: string;
  hoy: string;
  citas: CitaLista[];
  desde: number;
  hasta: number;
  etiquetas: Etiquetas;
  angosto?: boolean;
}) {
  const posiciones = distribuir(aBloques(citas));
  const huecos = Array.from({ length: (hasta - desde) * 2 }, (_, i) => desde * 60 + i * 30);
  const ahora = fecha === hoy ? aMinutos(horaEnChile(new Date().toISOString())) : null;
  const fechaLarga = formatearFechaLarga(fecha, hoy);
  return (
    <div className="relative h-full min-w-0">
      {huecos.map((m) => (
        <div
          key={`l${m}`}
          aria-hidden="true"
          style={{ top: (m - desde * 60) * PX_MIN }}
          className={`absolute inset-x-0 border-t ${m % 60 ? "border-dashed border-slate-100" : "border-slate-200"}`}
        />
      ))}
      {/* Las citas van antes que los huecos para que el teclado llegue primero a ellas. */}
      {citas.map((c) => {
        const p = posiciones.get(c.id) ?? { columna: 0, columnas: 1 };
        return (
          <BloqueCita
            key={c.id}
            c={c}
            desde={desde}
            columna={p.columna}
            columnas={p.columnas}
            etiquetas={etiquetas}
            angosto={angosto}
          />
        );
      })}
      {huecos.map((m) => (
        <Link
          key={`h${m}`}
          transitionTypes={ADELANTE}
          href={`/agenda/nueva?fecha=${fecha}&hora=${aHora(m)}`}
          aria-label={`Agendar el ${fechaLarga} a las ${aHora(m)}`}
          style={{ top: (m - desde * 60) * PX_MIN, height: PX_HORA / 2 }}
          className="group absolute inset-x-0 flex items-center px-2 outline-none hover:bg-marca-50/60 focus-visible:bg-marca-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-marca-500"
        >
          <span className="hidden text-xs font-semibold text-marca-700 group-hover:inline group-focus-visible:inline">
            + {aHora(m)}
          </span>
        </Link>
      ))}
      {ahora !== null && ahora >= desde * 60 && ahora <= hasta * 60 && (
        <div
          aria-hidden="true"
          style={{ top: (ahora - desde * 60) * PX_MIN }}
          className="pointer-events-none absolute inset-x-0 z-30 border-t-2 border-red-500"
        >
          <span className="absolute -left-1.5 -top-[5px] size-2 rounded-full bg-red-500" />
        </div>
      )}
    </div>
  );
}

function Horas({ desde, hasta }: { desde: number; hasta: number }) {
  return (
    <div aria-hidden="true" className="relative">
      {Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i).map((h) => (
        <span
          key={h}
          style={{ top: (h - desde) * PX_HORA }}
          className="absolute right-2 -translate-y-1/2 text-[11px] font-medium tabular-nums text-slate-500"
        >
          {aHora(h * 60)}
        </span>
      ))}
    </div>
  );
}

/** Horario de un día: horas a la izquierda y cada cita del alto de su duración. */
export function HorarioDia({
  fecha,
  hoy,
  citas,
  etiquetas,
}: {
  fecha: string;
  hoy: string;
  citas: CitaLista[];
  etiquetas: Etiquetas;
}) {
  const { desde, hasta } = rangoHoras(aBloques(citas));
  return (
    <div className="rounded-2xl border border-slate-200 bg-superficie py-3 pr-2 shadow-sm">
      <div className="grid grid-cols-[3.25rem_minmax(0,1fr)]" style={{ height: (hasta - desde) * PX_HORA }}>
        <Horas desde={desde} hasta={hasta} />
        <ColumnaDia fecha={fecha} hoy={hoy} citas={citas} desde={desde} hasta={hasta} etiquetas={etiquetas} />
      </div>
    </div>
  );
}

/** Horario de la semana (computador): una columna por día con sus horas. */
export function HorarioSemana({
  dias,
  hoy,
  porDia,
  etiquetas,
}: {
  dias: string[];
  hoy: string;
  porDia: Map<string, CitaLista[]>;
  etiquetas: Etiquetas;
}) {
  const { desde, hasta } = rangoHoras(aBloques(dias.flatMap((d) => porDia.get(d) ?? [])));
  const columnas = "grid grid-cols-[3.25rem_repeat(7,minmax(0,1fr))]";
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
      <div className={`${columnas} border-b border-slate-200`}>
        <span />
        {dias.map((d) => {
          const { dia, numero } = partesDia(d);
          const esHoy = d === hoy;
          const cantidad = (porDia.get(d) ?? []).filter((c) => ESTADOS_ACTIVOS.includes(c.estado)).length;
          return (
            <Link
              key={d}
              href={`/agenda?vista=dia&dia=${d}`}
              aria-label={`${formatearFechaLarga(d, hoy)}: ${cantidad} citas`}
              className="flex items-baseline justify-center gap-1.5 border-l border-slate-100 py-2 transition hover:bg-slate-50"
            >
              <span className={`text-[11px] font-semibold uppercase ${esHoy ? "text-marca-700" : "text-slate-500"}`}>{dia}</span>
              <span
                className={`flex size-7 items-center justify-center rounded-full text-base font-semibold ${
                  esHoy ? "bg-marca-600 text-white" : "text-slate-900"
                }`}
              >
                {numero}
              </span>
            </Link>
          );
        })}
      </div>
      <div className={`${columnas} py-3 pr-1`} style={{ height: (hasta - desde) * PX_HORA + 24 }}>
        <Horas desde={desde} hasta={hasta} />
        {dias.map((d) => (
          <div key={d} className="border-l border-slate-100">
            <ColumnaDia
              fecha={d}
              hoy={hoy}
              citas={porDia.get(d) ?? []}
              desde={desde}
              hasta={hasta}
              etiquetas={etiquetas}
              angosto
            />
          </div>
        ))}
      </div>
    </div>
  );
}
