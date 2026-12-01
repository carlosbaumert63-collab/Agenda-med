import type { Enums } from "@/lib/supabase/database.types";

/** Especialidades que se pueden elegir para aparecer en el buscador. */
export const ESPECIALIDADES = [
  "Reumatología",
  "Medicina Interna",
  "Medicina General",
  "Medicina Familiar",
  "Broncopulmonar",
  "Cardiología",
  "Dermatología",
  "Endocrinología",
  "Fisiatría",
  "Gastroenterología",
  "Geriatría",
  "Ginecología y Obstetricia",
  "Hematología",
  "Infectología",
  "Inmunología",
  "Nefrología",
  "Neurología",
  "Nutrición",
  "Oftalmología",
  "Oncología",
  "Otorrinolaringología",
  "Pediatría",
  "Psiquiatría",
  "Traumatología",
  "Urología",
] as const;

export const PREVISIONES_ATENCION = ["Fonasa", "Isapre", "Particular"] as const;

export const VALORES_MAXIMOS = [30000, 50000, 70000, 100000] as const;

export const DIAS_SEMANA = [
  { valor: "lun", corto: "Lun", largo: "lunes" },
  { valor: "mar", corto: "Mar", largo: "martes" },
  { valor: "mie", corto: "Mié", largo: "miércoles" },
  { valor: "jue", corto: "Jue", largo: "jueves" },
  { valor: "vie", corto: "Vie", largo: "viernes" },
  { valor: "sab", corto: "Sáb", largo: "sábado" },
] as const;

export const FRANJAS = [
  { valor: "manana", texto: "Mañana" },
  { valor: "tarde", texto: "Tarde" },
  { valor: "cualquiera", texto: "Cualquier horario" },
] as const;

export type Dia = (typeof DIAS_SEMANA)[number]["valor"];
export type Franja = (typeof FRANJAS)[number]["valor"];

/** 45000 -> "$45.000" */
export function formatearPesos(valor: number): string {
  return `$${new Intl.NumberFormat("es-CL").format(valor)}`;
}

/** ["lun", "mie"], "manana" -> "Lunes o miércoles, en la mañana" */
export function describirPreferencia(dias: string[], franja: string): string {
  const orden = DIAS_SEMANA.filter((d) => dias.includes(d.valor)).map((d) => d.largo);
  let textoDias: string;
  if (orden.length === 0 || orden.length === DIAS_SEMANA.length) textoDias = "cualquier día";
  else if (orden.length === 1) textoDias = orden[0];
  else textoDias = `${orden.slice(0, -1).join(", ")} o ${orden[orden.length - 1]}`;

  const textoFranja =
    franja === "manana" ? "en la mañana" : franja === "tarde" ? "en la tarde" : "a cualquier hora";
  const frase = `${textoDias}, ${textoFranja}`;
  return frase.charAt(0).toUpperCase() + frase.slice(1);
}

export const ESTADOS_SOLICITUD: Record<Enums<"estado_solicitud">, { texto: string; clases: string }> = {
  pendiente: { texto: "Esperando respuesta", clases: "bg-amber-50 text-amber-800" },
  aceptada: { texto: "Hora confirmada", clases: "bg-emerald-50 text-emerald-700" },
  rechazada: { texto: "No se pudo agendar", clases: "bg-slate-100 text-slate-600" },
  cancelada: { texto: "Cancelada", clases: "bg-slate-100 text-slate-600" },
};

const NUMERO_DIA: Record<string, number> = { lun: 1, mar: 2, mie: 3, jue: 4, vie: 5, sab: 6 };

/**
 * Primer día desde mañana que calza con los días que prefiere el paciente
 * (sin domingos). Sirve de fecha sugerida al asignar la hora.
 */
export function proximaFechaPreferida(hoy: string, dias: string[]): string {
  const buscados = dias.map((d) => NUMERO_DIA[d]).filter((n) => n !== undefined);
  const base = new Date(`${hoy}T12:00:00Z`);
  for (let i = 1; i <= 14; i++) {
    const fecha = new Date(base.getTime() + i * 86_400_000);
    const dia = fecha.getUTCDay();
    if (dia === 0) continue;
    if (buscados.length === 0 || buscados.includes(dia)) return fecha.toISOString().slice(0, 10);
  }
  return new Date(base.getTime() + 86_400_000).toISOString().slice(0, 10);
}

/** Hora sugerida según la franja que prefiere el paciente. */
export function horaSugerida(franja: string): string {
  return franja === "tarde" ? "15:00" : "09:00";
}
