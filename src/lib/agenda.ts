import type { Enums } from "@/lib/supabase/database.types";

export type EstadoCita = Enums<"estado_cita">;
export type EstadoControl = Enums<"estado_control">;

export const ESTADOS_CITA: Record<EstadoCita, { texto: string; clases: string }> = {
  agendada: { texto: "Agendada", clases: "bg-slate-100 text-slate-700" },
  confirmada: { texto: "Confirmada", clases: "bg-sky-50 text-sky-700" },
  atendida: { texto: "Atendida", clases: "bg-emerald-50 text-emerald-700" },
  no_asistio: { texto: "No asistió", clases: "bg-amber-50 text-amber-800" },
  cancelada: { texto: "Cancelada", clases: "bg-red-50 text-red-700" },
};

/** Estados que ocupan la hora en la agenda. */
export const ESTADOS_ACTIVOS: EstadoCita[] = ["agendada", "confirmada", "atendida"];

export const DURACIONES = [15, 20, 30, 45, 60, 90] as const;

/** Atajos para indicar el próximo control. */
export const PLAZOS_CONTROL = [
  { meses: 1, texto: "1 mes" },
  { meses: 2, texto: "2 meses" },
  { meses: 3, texto: "3 meses" },
  { meses: 6, texto: "6 meses" },
  { meses: 12, texto: "1 año" },
] as const;

/** Vistas de la agenda. */
export const VISTAS_AGENDA = [
  { valor: "dia", texto: "Día" },
  { valor: "semana", texto: "Semana" },
  { valor: "mes", texto: "Mes" },
  { valor: "anio", texto: "Año" },
] as const;
export type VistaAgenda = (typeof VISTAS_AGENDA)[number]["valor"];
export const COOKIE_VISTA = "vista_agenda";

export function esVista(v: unknown): v is VistaAgenda {
  return VISTAS_AGENDA.some((x) => x.valor === v);
}
