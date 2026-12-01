import "server-only";
import { formatearRut } from "@/lib/rut";
import type { createClient } from "@/lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof createClient>>;

function tipoImagen(bytes: Uint8Array): "png" | "jpg" | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "jpg";
  return null;
}

/**
 * Datos del médico y de la consulta para los documentos PDF (recetas y
 * órdenes). Devuelve null si quien llama no es el médico.
 */
export async function datosDelMedico(supabase: Cliente, conFirma: boolean) {
  const { data: sesion } = await supabase.auth.getClaims();
  const userId = sesion?.claims?.sub;
  if (!userId) return null;
  const { data: medico } = await supabase
    .from("miembros")
    .select("rol, nombre_completo, consulta_id")
    .eq("id", userId)
    .maybeSingle();
  if (medico?.rol !== "medico") return null;

  const { data: consulta } = await supabase
    .from("consultas")
    .select(
      "id, nombre, direccion, comuna, telefono, email_contacto, especialidad, medico_rut, medico_registro, tamano_receta, firma_actualizada_at",
    )
    .eq("id", medico.consulta_id)
    .single();
  if (!consulta) return null;

  let firma: { bytes: Uint8Array; tipo: "png" | "jpg" } | null = null;
  if (conFirma && consulta.firma_actualizada_at) {
    const { data: archivo } = await supabase.storage.from("firmas").download(`${consulta.id}/firma`);
    if (archivo) {
      const bytes = new Uint8Array(await archivo.arrayBuffer());
      const tipo = tipoImagen(bytes);
      if (tipo) firma = { bytes, tipo };
    }
  }

  return {
    tamano: (consulta.tamano_receta === "carta" ? "carta" : "media_carta") as "carta" | "media_carta",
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
    firma,
  };
}

export function respuestaPdf(pdf: Uint8Array, archivo: string): Response {
  return new Response(pdf.slice().buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${archivo}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
