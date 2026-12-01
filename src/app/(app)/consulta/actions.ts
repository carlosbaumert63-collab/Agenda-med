"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";

const ERROR_GENERICO = "No se pudo guardar. Revisa tu conexión e intenta de nuevo.";
const uuid = z.uuid();

export async function renombrarConsulta(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerSesionMedico();
  const valores = valoresDe(formData);
  const datos = z
    .object({ nombre: z.string().trim().min(1, "Escribe el nombre").max(120, "Máximo 120 caracteres") })
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const supabase = await createClient();
  const { error } = await supabase
    .from("consultas")
    .update({ nombre: datos.data.nombre })
    .eq("id", sesion.consulta.id);
  if (error) return { error: ERROR_GENERICO, valores };

  refresh();
  return { ok: "Nombre actualizado.", valores };
}

export async function invitarSecretaria(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerSesionMedico();
  const valores = valoresDe(formData);
  const datos = z
    .object({ email: z.string().trim().toLowerCase().pipe(z.email("Escribe un correo válido")) })
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const { email } = datos.data;
  if (email === sesion.email) {
    return { errores: { email: "Ese es tu propio correo." }, valores };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("invitaciones").insert({ email, rol: "secretaria" });
  if (error) {
    if (error.code === "23505") {
      return { errores: { email: "Ya invitaste a este correo." }, valores };
    }
    return { error: ERROR_GENERICO, valores };
  }

  refresh();
  return { ok: email };
}

export async function anularInvitacion(id: string) {
  await obtenerSesionMedico();
  if (!uuid.safeParse(id).success) return;
  const supabase = await createClient();
  await supabase.from("invitaciones").delete().eq("id", id);
  refresh();
}

export async function quitarAcceso(miembroId: string) {
  const sesion = await obtenerSesionMedico();
  if (!uuid.safeParse(miembroId).success || miembroId === sesion.userId) return;
  const supabase = await createClient();
  await supabase.from("miembros").delete().eq("id", miembroId);
  refresh();
}
