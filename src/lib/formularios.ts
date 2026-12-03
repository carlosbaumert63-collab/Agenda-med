import type { z } from "zod";

/** Estado que devuelven las Server Actions de formularios. */
export type EstadoFormulario = {
  /** Mensaje general de error (arriba del formulario). */
  error?: string;
  /** Mensaje de éxito. */
  ok?: string;
  /** Id del registro creado (ej. la evolución recién guardada). */
  id?: string;
  /** Errores por campo. */
  errores?: Record<string, string>;
  /** Advertencia que se puede ignorar confirmando (ej. choque de horario). */
  advertencia?: string;
  /** Valores enviados, para no perderlos si hay errores. */
  valores?: Record<string, string>;
};

export const estadoInicial: EstadoFormulario = {};

export function valoresDe(formData: FormData): Record<string, string> {
  const valores: Record<string, string> = {};
  formData.forEach((valor, clave) => {
    if (typeof valor === "string" && !clave.startsWith("$")) valores[clave] = valor;
  });
  return valores;
}

export function erroresDe(error: z.ZodError): Record<string, string> {
  const errores: Record<string, string> = {};
  for (const issue of error.issues) {
    const campo = String(issue.path[0] ?? "_");
    errores[campo] ??= issue.message;
  }
  return errores;
}
