import { z } from "zod";
import { PLANTILLAS_CERTIFICADO } from "./certificados";
import { esFecha } from "./fechas";

/**
 * Documentos emitidos que se guardan para verlos en el historial del paciente:
 * órdenes de exámenes y certificados. El PDF se vuelve a armar con estos datos.
 */

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || undefined)
    .optional();

const fecha = z.string().refine(esFecha, "Fecha inválida");

export const esquemaDocumento = z.discriminatedUnion("tipo", [
  z.object({
    tipo: z.literal("orden_examenes"),
    fecha,
    datos: z.object({
      examenes: z.array(z.string().trim().min(1).max(150)).min(1).max(40),
      diagnostico: textoOpcional(300),
      indicaciones: textoOpcional(500),
      firma: z.boolean().optional(),
    }),
  }),
  z.object({
    tipo: z.literal("certificado"),
    fecha,
    datos: z.object({
      texto: z.string().trim().min(1).max(3000),
      plantilla: z.enum(PLANTILLAS_CERTIFICADO.map((p) => p.id) as [string, ...string[]]).optional(),
      diagnostico: textoOpcional(300),
      firma: z.boolean().optional(),
    }),
  }),
]);

export type Documento = z.infer<typeof esquemaDocumento>;
export type TipoDocumento = Documento["tipo"];

export const NOMBRE_DOCUMENTO: Record<TipoDocumento, string> = {
  orden_examenes: "Orden de exámenes",
  certificado: "Certificado",
};

/** Lee un documento guardado; null si sus datos no son válidos. */
export function leerDocumento(fila: { tipo: string; fecha: string; datos: unknown }): Documento | null {
  const r = esquemaDocumento.safeParse(fila);
  return r.success ? r.data : null;
}

function recortar(texto: string, max: number): string {
  const t = texto.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}

/** Resumen corto para el historial: los exámenes o el tipo de certificado. */
export function resumenDocumento(d: Documento): string {
  if (d.tipo === "orden_examenes") {
    const [a, b, c, ...resto] = d.datos.examenes;
    const primeros = [a, b, c].filter(Boolean).join(", ");
    return recortar(resto.length ? `${primeros} y ${resto.length} más` : primeros, 200);
  }
  const plantilla = PLANTILLAS_CERTIFICADO.find((p) => p.id === d.datos.plantilla);
  return plantilla && plantilla.id !== "libre" ? plantilla.nombre : recortar(d.datos.texto, 120);
}

/** Dirección del PDF (la misma que usan los formularios de orden y certificado). */
export function urlDocumento(pacienteId: string, d: Documento): string {
  const p = new URLSearchParams();
  if (d.tipo === "orden_examenes") {
    p.set("examenes", d.datos.examenes.join("\n"));
    p.set("fecha", d.fecha);
    if (d.datos.diagnostico) p.set("diagnostico", d.datos.diagnostico);
    if (d.datos.indicaciones) p.set("indicaciones", d.datos.indicaciones);
  } else {
    p.set("texto", d.datos.texto);
    p.set("fecha", d.fecha);
    if (d.datos.diagnostico) p.set("diagnostico", d.datos.diagnostico);
  }
  if (d.datos.firma) p.set("firma", "1");
  const ruta = d.tipo === "orden_examenes" ? "orden-examenes" : "certificado";
  return `/pacientes/${pacienteId}/${ruta}/pdf?${p}`;
}

/** Texto estable del documento, para calcular su huella (mismo contenido = misma huella). */
export function contenidoCanonico(d: Documento): string {
  const datos = Object.entries(d.datos)
    .filter(([, v]) => v !== undefined && v !== false)
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([d.tipo, d.fecha, datos]);
}
