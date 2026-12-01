"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";

const uuid = z.uuid();
const esquema = z.object({
  medicamento: z.string().trim().min(1, "Escribe el medicamento").max(80, "Máximo 80 caracteres"),
  examenes: z.string().trim().min(1, "Escribe los exámenes").max(500, "Máximo 500 caracteres"),
  cada_meses: z.coerce
    .number({ message: "Escribe cada cuántos meses" })
    .int("Escribe un número entero")
    .min(1, "Mínimo 1 mes")
    .max(24, "Máximo 24 meses"),
});

export async function guardarPlantilla(
  plantillaId: string | null,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await obtenerSesionMedico();
  if (plantillaId && !uuid.safeParse(plantillaId).success) return { error: "No se encontró la plantilla." };
  const valores = valoresDe(formData);
  const datos = esquema.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const supabase = await createClient();
  const { error } = plantillaId
    ? await supabase.from("plantillas_examenes").update(datos.data).eq("id", plantillaId)
    : await supabase.from("plantillas_examenes").insert(datos.data);
  if (error) {
    if (error.code === "23505") return { errores: { medicamento: "Ya hay una plantilla para ese medicamento." }, valores };
    return { error: "No se pudo guardar. Intenta de nuevo.", valores };
  }
  refresh();
  return plantillaId ? { ok: "Guardado.", valores } : { ok: "Plantilla agregada." };
}

export async function eliminarPlantilla(plantillaId: string) {
  await obtenerSesionMedico();
  if (!uuid.safeParse(plantillaId).success) return;
  const supabase = await createClient();
  await supabase.from("plantillas_examenes").delete().eq("id", plantillaId);
  refresh();
}
