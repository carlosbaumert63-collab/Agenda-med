"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { obtenerSesion, obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { limpiarExamen } from "@/lib/evolucion";
import { esFecha } from "@/lib/fechas";
import { esquemaPaciente } from "./esquema";

const ERROR_GENERICO = "No se pudo guardar. Revisa tu conexión e intenta de nuevo.";
const uuid = z.uuid();

export async function crearPaciente(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await obtenerSesion();
  const valores = valoresDe(formData);
  const datos = esquemaPaciente.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const supabase = await createClient();
  const { data, error } = await supabase.from("pacientes").insert(datos.data).select("id").single();

  if (error) {
    if (error.code === "23505") {
      return { errores: { rut: "Ya hay un paciente registrado con este RUT." }, valores };
    }
    return { error: ERROR_GENERICO, valores };
  }

  redirect(`/pacientes/${data.id}`);
}

export async function editarPaciente(
  id: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await obtenerSesion();
  if (!uuid.safeParse(id).success) return { error: ERROR_GENERICO };
  const valores = valoresDe(formData);
  const datos = esquemaPaciente.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pacientes")
    .update(datos.data)
    .eq("id", id)
    .select("id");

  if (error) {
    if (error.code === "23505") {
      return { errores: { rut: "Ya hay otro paciente registrado con este RUT." }, valores };
    }
    return { error: ERROR_GENERICO, valores };
  }
  if (!data.length) return { error: "No se encontró el paciente." };

  redirect(`/pacientes/${id}`);
}

export async function eliminarPaciente(id: string) {
  await obtenerSesionMedico();
  if (!uuid.safeParse(id).success) return;
  const supabase = await createClient();
  const { error } = await supabase.from("pacientes").delete().eq("id", id);
  if (error) throw new Error("No se pudo eliminar el paciente.");
  redirect("/pacientes");
}

const esquemaFicha = z.object({
  diagnosticos: z.string().trim().max(5000, "Máximo 5000 caracteres"),
  antecedentes: z.string().trim().max(10000, "Máximo 10000 caracteres"),
  alergias: z.string().trim().max(2000, "Máximo 2000 caracteres"),
});

export async function guardarFichaClinica(
  pacienteId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await obtenerSesionMedico();
  if (!uuid.safeParse(pacienteId).success) return { error: ERROR_GENERICO };
  const valores = valoresDe(formData);
  const datos = esquemaFicha.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const vacio = (v: string) => (v === "" ? null : v);
  const supabase = await createClient();
  const { error } = await supabase.from("fichas_clinicas").upsert(
    {
      paciente_id: pacienteId,
      diagnosticos: vacio(datos.data.diagnosticos),
      antecedentes: vacio(datos.data.antecedentes),
      alergias: vacio(datos.data.alergias),
    },
    { onConflict: "paciente_id" },
  );
  if (error) return { error: ERROR_GENERICO, valores };

  refresh();
  return { ok: "Ficha clínica guardada.", valores };
}

const textoEvolucion = (max: number) =>
  z
    .string()
    .max(max, "El texto es demasiado largo")
    .optional()
    .transform((v) => v ?? "");

const esquemaEvolucion = z.object({
  fecha: z.string().refine(esFecha, "Elige una fecha válida"),
  motivo: textoEvolucion(2000),
  examen_fisico: textoEvolucion(20000),
  diagnostico: textoEvolucion(2000),
  indicaciones: textoEvolucion(20000),
});

/** Registra una atención: motivo, examen físico, diagnóstico e indicaciones. */
export async function registrarEvolucion(
  pacienteId: string,
  plantilla: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await obtenerSesionMedico();
  if (!uuid.safeParse(pacienteId).success) return { error: ERROR_GENERICO };
  const valores = valoresDe(formData);
  const datos = esquemaEvolucion.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const vacio = (v: string) => (v.trim() === "" ? null : v.trim());
  const fila = {
    paciente_id: pacienteId,
    fecha: datos.data.fecha,
    motivo: vacio(datos.data.motivo),
    examen_fisico: limpiarExamen(datos.data.examen_fisico, plantilla),
    diagnostico: vacio(datos.data.diagnostico),
    indicaciones: vacio(datos.data.indicaciones),
  };
  if (!fila.motivo && !fila.examen_fisico && !fila.diagnostico && !fila.indicaciones) {
    return { error: "Escribe al menos el motivo, el examen físico, el diagnóstico o las indicaciones.", valores };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("notas_clinicas").insert(fila);
  if (error) return { error: ERROR_GENERICO, valores };

  refresh();
  return { ok: "Evolución guardada." };
}

export async function vincularCuenta(pacienteId: string) {
  await obtenerSesionMedico();
  if (!uuid.safeParse(pacienteId).success) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("vincular_cuenta_ficha", { p_paciente: pacienteId });
  if (error) throw new Error("No se pudo vincular la cuenta.");
  refresh();
}

export async function desvincularCuenta(pacienteId: string) {
  await obtenerSesionMedico();
  if (!uuid.safeParse(pacienteId).success) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("desvincular_cuenta_ficha", { p_paciente: pacienteId });
  if (error) throw new Error("No se pudo desvincular la cuenta.");
  refresh();
}
