import { z } from "zod";
import { calcularEdad, formatearFechaCompleta } from "@/lib/fechas";
import { leerItems, normalizar } from "@/lib/medicamentos";
import { datosDelMedico, respuestaPdf } from "@/lib/recetas/documento";
import { generarRecetaPdf } from "@/lib/recetas/pdf";
import { formatearRut } from "@/lib/rut";
import { createClient } from "@/lib/supabase/server";

const noEncontrada = () => new Response("Receta no encontrada", { status: 404 });

/** PDF de la receta (solo para el médico de la consulta). */
export async function GET(_request: Request, ctx: RouteContext<"/recetas/[id]/pdf">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return noEncontrada();

  const supabase = await createClient();
  const { data: r } = await supabase
    .from("recetas")
    .select(
      "id, fecha, diagnostico, indicaciones, medicamentos, cronica, vence_el, con_firma, anulada_at, paciente:pacientes(nombres, apellidos, rut, fecha_nacimiento)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!r?.paciente) return noEncontrada();
  const base = await datosDelMedico(supabase, r.con_firma);
  if (!base) return noEncontrada();

  const pdf = await generarRecetaPdf({
    ...base,
    paciente: {
      nombre: `${r.paciente.nombres} ${r.paciente.apellidos}`,
      rut: formatearRut(r.paciente.rut),
      edad: r.paciente.fecha_nacimiento ? calcularEdad(r.paciente.fecha_nacimiento, r.fecha) : null,
    },
    fechaTexto: formatearFechaCompleta(r.fecha),
    diagnostico: r.diagnostico,
    items: leerItems(r.medicamentos),
    indicaciones: r.indicaciones,
    cronicaHasta: r.cronica && r.vence_el ? formatearFechaCompleta(r.vence_el) : null,
    folio: r.id.slice(0, 8).toUpperCase(),
    anulada: Boolean(r.anulada_at),
  });
  return respuestaPdf(pdf, `receta-${normalizar(r.paciente.apellidos).replace(/[^a-z0-9]+/g, "-")}-${r.fecha}.pdf`);
}
