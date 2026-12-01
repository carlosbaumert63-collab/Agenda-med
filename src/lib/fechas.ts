export const ZONA_HORARIA = "America/Santiago";

/** Fecha de hoy en Chile, formato YYYY-MM-DD. */
export function hoyEnChile(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_HORARIA }).format(new Date());
}

/** "2026-03-15" -> "15 mar 2026" */
export function formatearFecha(fecha: string): string {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(a, m - 1, d)));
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
