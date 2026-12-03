"use server";

import { createHash } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { obtenerSesion, obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { CAMPOS_ANTECEDENTES, CAMPOS_HABITOS } from "@/lib/antecedentes";
import { contenidoCanonico, esquemaDocumento, resumenDocumento, NOMBRE_DOCUMENTO } from "@/lib/documentos";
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

/** Un campo que no viene en el formulario (ej. gineco-obstétricos en un hombre) no se toca. */
const campoFicha = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .optional()
    .transform((v) => (v === undefined ? undefined : v || null));

const esquemaFicha = z.object({
  alergias: campoFicha(2000),
  ...Object.fromEntries(
    [...CAMPOS_ANTECEDENTES, ...CAMPOS_HABITOS].map((c) => [c.campo, campoFicha(c.max)] as const),
  ),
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

  const supabase = await createClient();
  const { error } = await supabase
    .from("fichas_clinicas")
    .upsert({ paciente_id: pacienteId, ...datos.data }, { onConflict: "paciente_id" });
  if (error) return { error: ERROR_GENERICO, valores };

  refresh();
  return { ok: "Antecedentes guardados." };
}

const textoEvolucion = (max: number) =>
  z
    .string()
    .max(max, "El texto es demasiado largo")
    .optional()
    .transform((v) => v ?? "");

const esquemaEvolucion = z.object({
  fecha: z.string().refine(esFecha, "Elige una fecha válida"),
  motivo: textoEvolucion(20000),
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
  const { data, error } = await supabase.from("notas_clinicas").insert(fila).select("id").single();
  if (error) return { error: ERROR_GENERICO, valores };

  refresh();
  return { ok: "Evolución guardada.", id: data.id };
}

/**
 * Guarda una orden de exámenes o un certificado al ver o compartir su PDF, para
 * que aparezca en el historial. El mismo documento dos veces se guarda una sola vez.
 */
export async function registrarDocumento(pacienteId: string, documento: unknown): Promise<boolean> {
  await obtenerSesionMedico();
  if (!uuid.safeParse(pacienteId).success) return false;
  const d = esquemaDocumento.safeParse(documento);
  if (!d.success) return false;

  const supabase = await createClient();
  const { error } = await supabase.from("documentos").upsert(
    {
      paciente_id: pacienteId,
      tipo: d.data.tipo,
      fecha: d.data.fecha,
      titulo: `${NOMBRE_DOCUMENTO[d.data.tipo]}: ${resumenDocumento(d.data)}`.slice(0, 200),
      datos: d.data.datos,
      huella: createHash("sha256").update(contenidoCanonico(d.data)).digest("hex"),
    },
    { onConflict: "paciente_id,huella", ignoreDuplicates: true },
  );
  return !error;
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
