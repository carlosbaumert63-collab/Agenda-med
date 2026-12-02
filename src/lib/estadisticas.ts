import { z } from "zod";

const numero = z.coerce.number().int().nonnegative().catch(0);

const esquema = z.object({
  por_mes: z
    .array(
      z.object({
        mes: z.string().regex(/^\d{4}-\d{2}$/),
        atendidas: numero,
        no_asistio: numero,
        canceladas: numero,
        sin_cerrar: numero,
        nuevos: numero,
      }),
    )
    .catch([]),
  pacientes: numero,
  controles_atrasados: numero,
  controles_proximos: numero,
  citas_proxima_semana: numero,
  avisos_cita_90: numero,
  confirmadas_por_correo_90: numero,
  prevision: z.array(z.object({ prevision: z.string(), cantidad: numero })).catch([]),
  diagnosticos: z.array(z.object({ diagnostico: z.string(), pacientes: numero })).catch([]),
});

export type Estadisticas = z.infer<typeof esquema>;
export type Mes = Estadisticas["por_mes"][number];

/** Lee lo que devuelve la base; si algo viene mal, usa ceros en vez de fallar. */
export function leerEstadisticas(json: unknown): Estadisticas {
  return esquema.parse(json ?? {});
}

/**
 * Porcentaje de inasistencia de los últimos `n` meses: no asistió sobre las
 * citas ya cerradas (atendidas + no asistió). null si no hay citas cerradas.
 */
export function tasaInasistencia(meses: Mes[], n = 3): number | null {
  const ultimos = meses.slice(-n);
  const cerradas = ultimos.reduce((s, m) => s + m.atendidas + m.no_asistio, 0);
  if (!cerradas) return null;
  return Math.round((ultimos.reduce((s, m) => s + m.no_asistio, 0) / cerradas) * 100);
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];

/** "2026-12" -> "dic" (con el año si es enero, para orientarse en el gráfico: "ene 27"). */
export function etiquetaMes(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  return m === 1 ? `${MESES[0]} ${String(a).slice(2)}` : MESES[m - 1];
}

/** "2026-12" -> "diciembre de 2026" */
export function nombreMesCompleto(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  return new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(a, m - 1, 15)),
  );
}

/** Marcas del eje para conteos: enteras, redondas (1, 2 o 5 por potencia de 10) y desde 0 (ej. máximo 7 -> 0, 5, 10). */
export function marcasEnteras(maximo: number): number[] {
  if (maximo <= 0) return [0, 1];
  const crudo = maximo / 3;
  const potencia = 10 ** Math.floor(Math.log10(crudo));
  const paso = Math.max(1, [1, 2, 5, 10].map((f) => f * potencia).find((p) => p >= crudo) ?? 10 * potencia);
  const tope = Math.ceil(maximo / paso) * paso;
  return Array.from({ length: tope / paso + 1 }, (_, i) => i * paso);
}
