"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { leerValor } from "@/lib/examenes";
import { esFecha, hoyEnChile } from "@/lib/fechas";
import { valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";

const uuid = z.uuid();

export async function registrarResultados(
  pacienteId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await obtenerSesionMedico();
  if (!uuid.safeParse(pacienteId).success) return { error: "No se encontró el paciente." };

  const texto = (v: FormDataEntryValue) => (typeof v === "string" ? v.trim() : "");
  const examenes = formData.getAll("examen").map(texto);
  const valores = formData.getAll("valor").map(texto);
  const unidades = formData.getAll("unidad").map(texto);
  const fecha = texto(formData.get("fecha") ?? "");
  const filas = examenes
    .map((examen, i) => ({ examen, valor: valores[i] ?? "", unidad: unidades[i] ?? "" }))
    // Las filas sin valor se ignoran (el formulario trae exámenes ya escritos).
    .map((f, indice) => ({ ...f, indice }))
    .filter((f) => f.valor);
  const guardados = valoresDe(formData);

  const errores: Record<string, string> = {};
  if (!esFecha(fecha) || fecha > hoyEnChile()) errores.fecha = "Elige la fecha del examen (no puede ser futura)";
  if (!filas.length) errores.filas = "Escribe el valor de al menos un examen";
  const registros = filas.flatMap((f) => {
    const i = f.indice;
    const valor = leerValor(f.valor);
    if (!f.examen) errores[`examen_${i}`] = "Escribe el examen";
    else if (f.examen.length > 80) errores[`examen_${i}`] = "Máximo 80 caracteres";
    if (valor === null) errores[`valor_${i}`] = "Escribe un número";
    if (f.unidad.length > 20) errores[`unidad_${i}`] = "Máximo 20 caracteres";
    return valor === null || !f.examen ? [] : [{ examen: f.examen, valor, unidad: f.unidad || null }];
  });
  if (Object.keys(errores).length) return { errores, valores: guardados };

  const supabase = await createClient();
  const { error } = await supabase
    .from("resultados_examenes")
    .insert(registros.map((r) => ({ ...r, paciente_id: pacienteId, fecha })));
  if (error) return { error: "No se pudo guardar. Revisa tu conexión e intenta de nuevo.", valores: guardados };

  redirect(`/pacientes/${pacienteId}/resultados?guardado=${registros.length}`);
}

export async function eliminarResultado(resultadoId: string) {
  await obtenerSesionMedico();
  if (!uuid.safeParse(resultadoId).success) return;
  const supabase = await createClient();
  const { error } = await supabase.from("resultados_examenes").delete().eq("id", resultadoId);
  if (error) throw new Error("No se pudo eliminar el resultado.");
  refresh();
}
