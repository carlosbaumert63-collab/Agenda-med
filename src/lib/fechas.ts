export const ZONA_HORARIA = "America/Santiago";

const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const RE_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function esFecha(valor: string): boolean {
  if (!RE_FECHA.test(valor)) return false;
  const [a, m, d] = valor.split("-").map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

export function esHora(valor: string): boolean {
  return RE_HORA.test(valor);
}

function aFecha(fecha: string): Date {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function deFecha(f: Date): string {
  return f.toISOString().slice(0, 10);
}

/** Fecha de hoy en Chile, formato YYYY-MM-DD. */
export function hoyEnChile(): string {
  return fechaEnChile(new Date().toISOString());
}

/** Fecha (YYYY-MM-DD) en Chile de un timestamp. */
export function fechaEnChile(timestamp: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_HORARIA }).format(new Date(timestamp));
}

/** Hora (HH:MM) en Chile de un timestamp. */
export function horaEnChile(timestamp: string): string {
  return new Intl.DateTimeFormat("es-CL", {
    timeZone: ZONA_HORARIA,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(timestamp));
}

/** Hora de Chile + minutos, en HH:MM. */
export function horaFin(timestamp: string, minutos: number): string {
  return horaEnChile(new Date(new Date(timestamp).getTime() + minutos * 60_000).toISOString());
}

/**
 * Texto que Postgres interpreta como fecha y hora de Chile (con su horario
 * de verano/invierno), para guardar o filtrar columnas timestamptz.
 */
export function momentoChile(fecha: string, hora = "00:00"): string {
  return `${fecha} ${hora} ${ZONA_HORARIA}`;
}

export function sumarDias(fecha: string, dias: number): string {
  const f = aFecha(fecha);
  f.setUTCDate(f.getUTCDate() + dias);
  return deFecha(f);
}

/** Suma meses; si el día no existe en el mes destino, usa el último día (31 ene + 1 mes = 28/29 feb). */
export function sumarMeses(fecha: string, meses: number): string {
  const [a, m, d] = fecha.split("-").map(Number);
  const totalMeses = a * 12 + (m - 1) + meses;
  const anio = Math.floor(totalMeses / 12);
  const mes = totalMeses % 12;
  const ultimoDia = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  return deFecha(new Date(Date.UTC(anio, mes, Math.min(d, ultimoDia))));
}

/** Lunes de la semana de una fecha. */
export function inicioSemana(fecha: string): string {
  const dia = aFecha(fecha).getUTCDay(); // 0 = domingo
  return sumarDias(fecha, dia === 0 ? -6 : 1 - dia);
}

export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / 86_400_000);
}

function mayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function formato(fecha: string, opciones: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("es-CL", { ...opciones, timeZone: "UTC" }).format(aFecha(fecha));
}

/** "2026-03-15" -> "15 de marzo de 2026" */
export function formatearFechaCompleta(fecha: string): string {
  return formato(fecha, { day: "numeric", month: "long", year: "numeric" });
}

/** "2026-03-15" -> "15 mar 2026" */
export function formatearFecha(fecha: string): string {
  return formato(fecha, { day: "numeric", month: "short", year: "numeric" });
}

/** "2026-03-15" -> "Domingo, 15 de marzo" (agrega el año si no es el actual). */
export function formatearFechaLarga(fecha: string, hoy: string = hoyEnChile()): string {
  const mismoAnio = fecha.slice(0, 4) === hoy.slice(0, 4);
  return mayuscula(formato(fecha, {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(mismoAnio ? {} : { year: "numeric" }),
  }));
}

/** "2026-03-15" -> "15 de marzo" (agrega el año si no es el actual). */
export function formatearDiaMes(fecha: string, hoy: string = hoyEnChile()): string {
  const mismoAnio = fecha.slice(0, 4) === hoy.slice(0, 4);
  return formato(fecha, { day: "numeric", month: "long", ...(mismoAnio ? {} : { year: "numeric" }) });
}

/** "2026-03-15" -> "Marzo de 2026" */
export function formatearMes(fecha: string): string {
  return mayuscula(formato(fecha, { month: "long", year: "numeric" }));
}

/** "2026-03-15" -> { dia: "dom", numero: "15" } */
export function partesDia(fecha: string): { dia: string; numero: string } {
  return {
    dia: formato(fecha, { weekday: "short" }).replace(".", ""),
    numero: String(aFecha(fecha).getUTCDate()),
  };
}

/** Timestamp -> "15 mar 2026, 10:30" en hora de Chile. */
export function formatearFechaHora(timestamp: string): string {
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: ZONA_HORARIA,
  }).format(new Date(timestamp));
}

/** Edad en años cumplidos a la fecha de hoy en Chile. */
export function calcularEdad(fechaNacimiento: string, hoy: string = hoyEnChile()): number {
  const [an, mn, dn] = fechaNacimiento.split("-").map(Number);
  const [ah, mh, dh] = hoy.split("-").map(Number);
  let edad = ah - an;
  if (mh < mn || (mh === mn && dh < dn)) edad--;
  return edad;
}

/** Primer día del mes de una fecha. */
export function inicioMes(fecha: string): string {
  return `${fecha.slice(0, 7)}-01`;
}

/** Semanas (lunes a domingo) que cubren el mes de la fecha, para dibujar un calendario. */
export function cuadriculaMes(fecha: string): string[][] {
  const primero = inicioMes(fecha);
  const siguienteMes = sumarMeses(primero, 1);
  const semanas: string[][] = [];
  for (let lunes = inicioSemana(primero); lunes < siguienteMes; lunes = sumarDias(lunes, 7)) {
    semanas.push(Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i)));
  }
  return semanas;
}

/** "2026-11-30".."2026-12-06" -> "30 nov – 6 dic" */
export function formatearRango(desde: string, hasta: string): string {
  const corto = (f: string) => formato(f, { day: "numeric", month: "short" }).replace(".", "");
  return `${corto(desde)} – ${corto(hasta)}`;
}

/** "2026-03-15" -> "Marzo" */
export function nombreMes(fecha: string): string {
  return mayuscula(formato(fecha, { month: "long" }));
}
