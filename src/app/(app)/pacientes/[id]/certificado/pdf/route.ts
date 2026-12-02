import { z } from "zod";
import { calcularEdad, esFecha, formatearFechaCompleta, hoyEnChile } from "@/lib/fechas";
import { normalizar } from "@/lib/medicamentos";
import { datosDelMedico, respuestaPdf } from "@/lib/recetas/documento";
import { generarCertificadoPdf } from "@/lib/recetas/pdf";
import { formatearRut } from "@/lib/rut";
import { createClient } from "@/lib/supabase/server";

const noEncontrado = () => new Response("Paciente no encontrado", { status: 404 });

/**
 * PDF de un certificado médico (no se guarda: se arma con los datos de la URL).
 * ?texto=...&fecha=AAAA-MM-DD&diagnostico=...&firma=1
 */
export async function GET(request: Request, ctx: RouteContext<"/pacientes/[id]/certificado/pdf">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return noEncontrado();
  const parametros = new URL(request.url).searchParams;
  const texto = (parametros.get("texto") ?? "").trim().slice(0, 3000);
  if (!texto) return new Response("Falta el texto del certificado", { status: 400 });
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

  const pdf = await generarCertificadoPdf({
    ...base,
    paciente: {
      nombre: `${p.nombres} ${p.apellidos}`,
      rut: formatearRut(p.rut),
      edad: p.fecha_nacimiento ? calcularEdad(p.fecha_nacimiento, fecha) : null,
    },
    fechaTexto: formatearFechaCompleta(fecha),
    diagnostico: (parametros.get("diagnostico") ?? "").trim().slice(0, 300) || null,
    indicaciones: null,
    texto,
    folio: `CM-${fecha.replaceAll("-", "")}`,
    anulada: false,
  });
  return respuestaPdf(pdf, `certificado-${normalizar(p.apellidos).replace(/[^a-z0-9]+/g, "-")}-${fecha}.pdf`);
}
