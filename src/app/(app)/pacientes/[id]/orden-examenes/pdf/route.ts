import { z } from "zod";
import { calcularEdad, esFecha, formatearFechaCompleta, hoyEnChile } from "@/lib/fechas";
import { listaDeExamenes } from "@/lib/examenes";
import { normalizar } from "@/lib/medicamentos";
import { datosDelMedico, respuestaPdf } from "@/lib/recetas/documento";
import { generarOrdenExamenesPdf } from "@/lib/recetas/pdf";
import { formatearRut } from "@/lib/rut";
import { createClient } from "@/lib/supabase/server";

const noEncontrado = () => new Response("Paciente no encontrado", { status: 404 });
const texto = (v: string | null, max: number) => (v ?? "").trim().slice(0, max) || null;

/**
 * PDF de una orden de exámenes (no se guarda: se arma con los datos de la URL).
 * ?examenes=Hemograma%0AVHS&diagnostico=...&indicaciones=...&fecha=AAAA-MM-DD&firma=1
 */
export async function GET(request: Request, ctx: RouteContext<"/pacientes/[id]/orden-examenes/pdf">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return noEncontrado();
  const parametros = new URL(request.url).searchParams;
  const examenes = listaDeExamenes(parametros.get("examenes"))
    .map((e) => e.slice(0, 150))
    .slice(0, 40);
  if (!examenes.length) return new Response("Faltan los exámenes", { status: 400 });
  const fechaPedida = parametros.get("fecha") ?? "";
  const fecha = esFecha(fechaPedida) ? fechaPedida : hoyEnChile();

  const supabase = await createClient();
  const base = await datosDelMedico(supabase, parametros.get("firma") === "1");
  if (!base) return noEncontrado();
  const { data: p } = await supabase
    .from("pacientes")
    .select("nombres, apellidos, rut, fecha_nacimiento")
    .eq("id", id)
    .maybeSingle();
  if (!p) return noEncontrado();

  const pdf = await generarOrdenExamenesPdf({
    ...base,
    paciente: {
      nombre: `${p.nombres} ${p.apellidos}`,
      rut: formatearRut(p.rut),
      edad: p.fecha_nacimiento ? calcularEdad(p.fecha_nacimiento, fecha) : null,
    },
    fechaTexto: formatearFechaCompleta(fecha),
    diagnostico: texto(parametros.get("diagnostico"), 300),
    indicaciones: texto(parametros.get("indicaciones"), 500),
    examenes,
    folio: `OE-${fecha.replaceAll("-", "")}`,
    anulada: false,
  });
  return respuestaPdf(pdf, `orden-examenes-${normalizar(p.apellidos).replace(/[^a-z0-9]+/g, "-")}-${fecha}.pdf`);
}
