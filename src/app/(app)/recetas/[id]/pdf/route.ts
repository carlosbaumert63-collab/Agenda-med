import { z } from "zod";
import { calcularEdad, formatearFechaCompleta } from "@/lib/fechas";
import { leerItems, normalizar } from "@/lib/medicamentos";
import { generarRecetaPdf } from "@/lib/recetas/pdf";
import { formatearRut } from "@/lib/rut";
import { createClient } from "@/lib/supabase/server";

const noEncontrada = () => new Response("Receta no encontrada", { status: 404 });

function tipoImagen(bytes: Uint8Array): "png" | "jpg" | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "jpg";
  return null;
}

/** PDF de la receta (solo para el médico de la consulta). */
export async function GET(_request: Request, ctx: RouteContext<"/recetas/[id]/pdf">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return noEncontrada();

  const supabase = await createClient();
  const { data: sesion } = await supabase.auth.getClaims();
  const userId = sesion?.claims?.sub;
  if (!userId) return new Response("Inicia sesión", { status: 401 });
  const { data: medico } = await supabase
    .from("miembros")
    .select("rol, nombre_completo, consulta_id")
    .eq("id", userId)
    .maybeSingle();
  if (medico?.rol !== "medico") return noEncontrada();

  const [{ data: r }, { data: consulta }] = await Promise.all([
    supabase
      .from("recetas")
      .select(
        "id, fecha, diagnostico, indicaciones, medicamentos, cronica, vence_el, con_firma, anulada_at, paciente:pacientes(nombres, apellidos, rut, fecha_nacimiento)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("consultas")
      .select(
        "id, nombre, direccion, comuna, telefono, email_contacto, especialidad, medico_rut, medico_registro, tamano_receta, firma_actualizada_at",
      )
      .eq("id", medico.consulta_id)
      .single(),
  ]);
  if (!r?.paciente || !consulta) return noEncontrada();

  let firma: { bytes: Uint8Array; tipo: "png" | "jpg" } | null = null;
  if (r.con_firma && consulta.firma_actualizada_at) {
    const { data: archivo } = await supabase.storage.from("firmas").download(`${consulta.id}/firma`);
    if (archivo) {
      const bytes = new Uint8Array(await archivo.arrayBuffer());
      const tipo = tipoImagen(bytes);
      if (tipo) firma = { bytes, tipo };
    }
  }

  const pdf = await generarRecetaPdf({
    tamano: consulta.tamano_receta === "carta" ? "carta" : "media_carta",
    medico: {
      nombre: medico.nombre_completo,
      especialidad: consulta.especialidad,
      rut: consulta.medico_rut ? formatearRut(consulta.medico_rut) : null,
      registro: consulta.medico_registro,
    },
    consulta: {
      nombre: consulta.nombre,
      direccion: consulta.direccion,
      comuna: consulta.comuna,
      telefono: consulta.telefono,
      email: consulta.email_contacto,
    },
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
    firma,
    folio: r.id.slice(0, 8).toUpperCase(),
    anulada: Boolean(r.anulada_at),
  });

  const archivo = `receta-${normalizar(r.paciente.apellidos).replace(/[^a-z0-9]+/g, "-")}-${r.fecha}.pdf`;
  return new Response(pdf.slice().buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${archivo}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
