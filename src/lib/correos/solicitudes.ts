import { fechaEnChile, formatearFechaLarga, horaEnChile, hoyEnChile } from "@/lib/fechas";
import { describirPreferencia } from "@/lib/portal";
import type { Correo } from "@/lib/recordatorios/plantilla";
import { armarCorreo, type Bloque } from "./base";

function primerNombre(nombres: string): string {
  return nombres.trim().split(/\s+/)[0] ?? nombres;
}

/** Aviso al médico: un paciente pidió hora desde el portal. */
export function correoNuevaSolicitud(d: {
  consultaNombre: string;
  pacienteNombre: string;
  motivo: string;
  dias: string[];
  franja: string;
  comentario: string | null;
  url: string;
}): Correo {
  const bloques: Bloque[] = [
    { tipo: "parrafo", texto: `${d.pacienteNombre} pidió hora desde Agenda Med.` },
    { tipo: "destacado", titulo: "Motivo", texto: d.motivo },
    { tipo: "destacado", titulo: "Le acomoda", texto: describirPreferencia(d.dias, d.franja) },
    ...(d.comentario ? [{ tipo: "destacado" as const, titulo: "Comentario", texto: d.comentario }] : []),
    { tipo: "boton", texto: "Ver la solicitud y asignar hora", url: d.url },
  ];
  return armarCorreo({
    asunto: `Nueva solicitud de hora: ${d.pacienteNombre}`,
    encabezado: d.consultaNombre,
    saludo: "Hola:",
    bloques,
  });
}

/** Aviso al paciente: su hora quedó confirmada. */
export function correoSolicitudAceptada(
  d: {
    pacienteNombres: string;
    medicoNombre: string;
    consultaNombre: string;
    inicio: string;
    direccion: string | null;
    telefono: string | null;
    mensaje: string | null;
    url: string;
  },
  hoy: string = hoyEnChile(),
): Correo {
  const fecha = formatearFechaLarga(fechaEnChile(d.inicio), hoy);
  const fechaMinuscula = fecha.charAt(0).toLowerCase() + fecha.slice(1);
  const hora = horaEnChile(d.inicio);
  const contacto = [d.direccion, d.telefono ? `Teléfono: ${d.telefono}` : null].filter(Boolean).join(" · ");

  const bloques: Bloque[] = [
    { tipo: "parrafo", texto: `Tu hora con ${d.medicoNombre} quedó confirmada.` },
    { tipo: "destacado", titulo: "Cuándo", texto: `${fecha} a las ${hora} horas` },
    ...(contacto ? [{ tipo: "destacado" as const, titulo: "Dónde", texto: contacto }] : []),
    ...(d.mensaje ? [{ tipo: "destacado" as const, titulo: "Mensaje de la consulta", texto: d.mensaje }] : []),
    { tipo: "boton", texto: "Ver mis horas", url: d.url },
  ];
  return armarCorreo({
    asunto: `Hora confirmada: ${fechaMinuscula} a las ${hora}`,
    encabezado: d.consultaNombre,
    saludo: `Hola ${primerNombre(d.pacienteNombres)}:`,
    bloques,
    firma: d.consultaNombre,
    pie: "Si no puedes asistir, avisa a la consulta.",
  });
}

/** Aviso al paciente: su solicitud no se pudo agendar. */
export function correoSolicitudRechazada(d: {
  pacienteNombres: string;
  medicoNombre: string;
  consultaNombre: string;
  mensaje: string | null;
  url: string;
}): Correo {
  const bloques: Bloque[] = [
    { tipo: "parrafo", texto: `Tu solicitud de hora con ${d.medicoNombre} no pudo ser agendada.` },
    ...(d.mensaje ? [{ tipo: "destacado" as const, titulo: "Mensaje de la consulta", texto: d.mensaje }] : []),
    { tipo: "parrafo", texto: "Puedes volver a pedir hora o buscar otro médico en Agenda Med." },
    { tipo: "boton", texto: "Buscar médico", url: d.url },
  ];
  return armarCorreo({
    asunto: `Tu solicitud de hora en ${d.consultaNombre}`,
    encabezado: d.consultaNombre,
    saludo: `Hola ${primerNombre(d.pacienteNombres)}:`,
    bloques,
    firma: d.consultaNombre,
  });
}
