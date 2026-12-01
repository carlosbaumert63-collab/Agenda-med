"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { esFecha, hoyEnChile, sumarMeses } from "@/lib/fechas";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { VIGENCIAS_MESES, itemReceta, leerItems, plantillasQueAplican, unirExamenes } from "@/lib/medicamentos";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";

const ERROR_GENERICO = "No se pudo guardar. Revisa tu conexión e intenta de nuevo.";
const uuid = z.uuid();

const esquemaReceta = z.object({
  fecha: z.string().refine(esFecha, "Elige una fecha válida"),
  diagnostico: z.string().trim().max(300, "Máximo 300 caracteres").default(""),
  indicaciones: z.string().trim().max(1500, "Máximo 1500 caracteres").default(""),
  cronica: z
    .literal("on")
    .optional()
    .transform((v) => v === "on"),
  vigencia_meses: z.coerce
    .number()
    .int()
    .refine((v) => (VIGENCIAS_MESES as readonly number[]).includes(v), "Elige la vigencia"),
  con_firma: z
    .literal("on")
    .optional()
    .transform((v) => v === "on"),
});

export async function crearReceta(
  pacienteId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await obtenerSesionMedico();
  if (!uuid.safeParse(pacienteId).success) return { error: ERROR_GENERICO };

  // Los medicamentos llegan como listas paralelas (una fila por medicamento).
  const texto = (v: FormDataEntryValue) => (typeof v === "string" ? v : "");
  const medicamentos = formData.getAll("medicamento").map(texto);
  const indicaciones = formData.getAll("indicacion").map(texto);
  const cantidades = formData.getAll("cantidad").map(texto);
  const filas = medicamentos
    .map((medicamento, i) => ({ medicamento, indicacion: indicaciones[i] ?? "", cantidad: cantidades[i] ?? "" }))
    .filter((f) => f.medicamento.trim() || f.indicacion.trim() || f.cantidad.trim());

  const valores = { ...valoresDe(formData), items: JSON.stringify(filas) };
  const errores: Record<string, string> = {};
  const items = filas.flatMap((fila, i) => {
    const r = itemReceta.safeParse(fila);
    if (r.success) return [r.data];
    for (const issue of r.error.issues) errores[`${String(issue.path[0])}_${i}`] ??= issue.message;
    return [];
  });
  if (!filas.length) errores.medicamentos = "Agrega al menos un medicamento";

  const datos = esquemaReceta.safeParse(Object.fromEntries(formData));
  if (!datos.success) Object.assign(errores, erroresDe(datos.error));
  if (Object.keys(errores).length || !datos.success) return { errores, valores };

  const { fecha, diagnostico, cronica, vigencia_meses, con_firma } = datos.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recetas")
    .insert({
      paciente_id: pacienteId,
      fecha,
      diagnostico: diagnostico || null,
      indicaciones: datos.data.indicaciones || null,
      medicamentos: items,
      cronica,
      vigencia_meses: cronica ? vigencia_meses : null,
      con_firma,
    })
    .select("id")
    .single();
  if (error) return { error: ERROR_GENERICO, valores };

  redirect(`/recetas/${data.id}?nueva=1`);
}

export async function anularReceta(recetaId: string) {
  await obtenerSesionMedico();
  if (!uuid.safeParse(recetaId).success) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("recetas")
    .update({ anulada_at: new Date().toISOString() })
    .eq("id", recetaId)
    .is("anulada_at", null);
  if (error) throw new Error("No se pudo anular la receta.");
  refresh();
}

/**
 * Suma los exámenes sugeridos por los medicamentos de la receta al próximo
 * control del paciente. Si no tiene control, lo crea con el plazo más corto
 * de las plantillas que aplican.
 */
export async function agregarExamenesAlControl(recetaId: string) {
  await obtenerSesionMedico();
  if (!uuid.safeParse(recetaId).success) return;
  const supabase = await createClient();
  const [{ data: receta }, { data: plantillas }] = await Promise.all([
    supabase.from("recetas").select("paciente_id, medicamentos").eq("id", recetaId).single(),
    supabase.from("plantillas_examenes").select("medicamento, examenes, cada_meses"),
  ]);
  if (!receta) return;
  const aplican = plantillasQueAplican(leerItems(receta.medicamentos), plantillas ?? []);
  if (!aplican.length) return;

  const { data: control } = await supabase
    .from("controles")
    .select("id, examenes")
    .eq("paciente_id", receta.paciente_id)
    .in("estado", ["pendiente", "agendado"])
    .maybeSingle();

  const examenes = unirExamenes(control?.examenes, ...aplican.map((p) => p.examenes)).slice(0, 2000);
  const { error } = control
    ? await supabase.from("controles").update({ examenes }).eq("id", control.id)
    : await supabase.from("controles").insert({
        paciente_id: receta.paciente_id,
        fecha_objetivo: sumarMeses(hoyEnChile(), Math.min(...aplican.map((p) => p.cada_meses))),
        examenes,
      });
  if (error) throw new Error("No se pudieron agregar los exámenes al control.");
  refresh();
}
