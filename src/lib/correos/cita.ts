import { fechaEnChile, formatearFechaLarga, horaEnChile, hoyEnChile, sumarDias } from "@/lib/fechas";
import type { Correo } from "@/lib/recordatorios/plantilla";
import { armarCorreo, type Bloque } from "./base";

function primerNombre(nombres: string): string {
  return nombres.trim().split(/\s+/)[0] ?? nombres;
}

/**
 * Recordatorio de una cita (se envía el día antes). Si la cita aún no está
 * confirmada, lleva el botón «Confirmar asistencia».
 */
export function correoRecordatorioCita(
  d: {
    pacienteNombres: string;
    inicio: string;
    consulta: { nombre: string; telefono: string | null; direccion: string | null };
    /** Enlace para confirmar; null si la cita ya está confirmada. */
    urlConfirmar: string | null;
  },
  hoy: string = hoyEnChile(),
): Correo {
  const dia = fechaEnChile(d.inicio);
  const fecha = formatearFechaLarga(dia, hoy);
  const cuando = `${dia === sumarDias(hoy, 1) ? "mañana, " : ""}${fecha.charAt(0).toLowerCase()}${fecha.slice(1)}`;
  const hora = horaEnChile(d.inicio);

  const bloques: Bloque[] = [
    { tipo: "parrafo", texto: `Te recordamos tu hora en ${d.consulta.nombre} ${cuando} a las ${hora}.` },
    ...(d.consulta.direccion ? [{ tipo: "destacado" as const, titulo: "Dirección", texto: d.consulta.direccion }] : []),
    ...(d.urlConfirmar
      ? [
          { tipo: "parrafo" as const, texto: "¿Vas a venir? Confírmalo con un clic:" },
          { tipo: "boton" as const, texto: "Confirmar asistencia", url: d.urlConfirmar },
        ]
      : []),
    {
      tipo: "parrafo",
      texto: d.consulta.telefono
        ? `Si no puedes asistir, avísanos al ${d.consulta.telefono} para darle la hora a otro paciente.`
        : "Si no puedes asistir, avísanos respondiendo este correo para darle la hora a otro paciente.",
    },
  ];

  return armarCorreo({
    asunto: `Recordatorio: tu hora ${dia === sumarDias(hoy, 1) ? "mañana" : `el ${fecha.toLowerCase()}`} a las ${hora}`,
    encabezado: d.consulta.nombre,
    saludo: `Hola ${primerNombre(d.pacienteNombres)}:`,
    bloques,
    firma: d.consulta.nombre,
    pie: "Recibes este correo porque autorizaste recordatorios de tus horas. Si no deseas recibirlos, responde a este correo.",
  });
}
