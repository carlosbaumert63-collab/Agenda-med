"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { esFecha } from "@/lib/fechas";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";

const ERROR_GENERICO = "No se pudo guardar. Revisa tu conexión e intenta de nuevo.";
const uuid = z.uuid();

const esquemaControl = z.object({
  fecha_objetivo: z
    .string()
    .refine(esFecha, "Elige la fecha aproximada del control")
    .refine((v) => v >= "2000-01-01", "Fecha no válida")
    .optional(),
  examenes: z
    .string()
    .trim()
    .max(2000, "Máximo 2000 caracteres")
    .transform((v) => (v ? v : null)),
  dias_aviso: z.coerce
    .number({ message: "Escribe un número de días" })
    .int("Escribe un número entero de días")
    .min(1, "Mínimo 1 día")
    .max(60, "Máximo 60 días"),
});

export async function guardarControl(
  pacienteId: string,
  controlId: string | null,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await obtenerSesion();
  if (!uuid.safeParse(pacienteId).success || (controlId && !uuid.safeParse(controlId).success)) {
    return { error: ERROR_GENERICO };
  }
  const valores = valoresDe(formData);
  const datos = esquemaControl.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const { fecha_objetivo, examenes, dias_aviso } = datos.data;
  const supabase = await createClient();

  if (controlId) {
    // Si el control ya tiene hora agendada, la fecha la define la cita.
    const { data, error } = await supabase
      .from("controles")
      .update({ examenes, dias_aviso, ...(fecha_objetivo ? { fecha_objetivo } : {}) })
      .eq("id", controlId)
      .eq("paciente_id", pacienteId)
      .select("id");
    if (error) return { error: ERROR_GENERICO, valores };
    if (!data.length) return { error: "No se encontró el control." };
  } else {
    if (!fecha_objetivo) {
      return { errores: { fecha_objetivo: "Elige la fecha aproximada del control" }, valores };
    }
    const { error } = await supabase
      .from("controles")
      .insert({ paciente_id: pacienteId, fecha_objetivo, examenes, dias_aviso });
    if (error) {
      if (error.code === "23505") {
        return { error: "Este paciente ya tiene un próximo control. Edítalo en vez de crear otro.", valores };
      }
      return { error: ERROR_GENERICO, valores };
    }
  }

  refresh();
  return { ok: "Control guardado." };
}

export async function cancelarControl(controlId: string) {
  await obtenerSesion();
  if (!uuid.safeParse(controlId).success) return;
  const supabase = await createClient();
  const { error } = await supabase.from("controles").update({ estado: "cancelado" }).eq("id", controlId);
  if (error) throw new Error("No se pudo cancelar el control.");
  refresh();
}
