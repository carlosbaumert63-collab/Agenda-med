import { z } from "zod";
import { calcularEdad, formatearFechaCompleta } from "@/lib/fechas";
import { normalizar } from "@/lib/medicamentos";
import { datosDelMedico, respuestaPdf } from "@/lib/recetas/documento";
import { generarInformePdf } from "@/lib/recetas/pdf";
import { formatearRut } from "@/lib/rut";
import { createClient } from "@/lib/supabase/server";

const noEncontrado = () => new Response("Atención no encontrada", { status: 404 });

/**
 * PDF del informe de una atención (evolución del paciente). Solo el médico.
 * ?firma=1 incluye la imagen de su firma y timbre.
 */
export async function GET(request: Request, ctx: RouteContext<"/pacientes/[id]/evolucion/[nota]/pdf">) {
  const { id, nota } = await ctx.params;
  if (!z.uuid().safeParse(id).success || !z.uuid().safeParse(nota).success) return noEncontrado();

  const supabase = await createClient();
  const base = await datosDelMedico(supabase, new URL(request.url).searchParams.get("firma") === "1");
  if (!base) return noEncontrado();
  const [{ data: p }, { data: n }] = await Promise.all([
    supabase.from("pacientes").select("nombres, apellidos, rut, fecha_nacimiento").eq("id", id).maybeSingle(),
    supabase
      .from("notas_clinicas")
      .select("id, fecha, contenido, motivo, examen_fisico, diagnostico, indicaciones")
      .eq("id", nota)
      .eq("paciente_id", id)
      .maybeSingle(),
  ]);
  if (!p || !n) return noEncontrado();

  const secciones = [
    { titulo: "Motivo de consulta y anamnesis", texto: n.motivo },
    { titulo: "Examen físico", texto: n.examen_fisico },
    { titulo: "Indicaciones y plan", texto: n.indicaciones },
    { titulo: "Nota", texto: n.contenido },
  ].filter((s): s is { titulo: string; texto: string } => Boolean(s.texto?.trim()));

  const pdf = await generarInformePdf({
    ...base,
    paciente: {
      nombre: `${p.nombres} ${p.apellidos}`,
      rut: formatearRut(p.rut),
      edad: p.fecha_nacimiento ? calcularEdad(p.fecha_nacimiento, n.fecha) : null,
    },
    fechaTexto: formatearFechaCompleta(n.fecha),
    diagnostico: n.diagnostico,
    indicaciones: null,
    secciones,
    folio: `IA-${n.fecha.replaceAll("-", "")}-${n.id.slice(0, 4).toUpperCase()}`,
    anulada: false,
  });
  return respuestaPdf(pdf, `informe-${normalizar(p.apellidos).replace(/[^a-z0-9]+/g, "-")}-${n.fecha}.pdf`);
}
