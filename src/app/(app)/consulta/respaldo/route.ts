import { hoyEnChile } from "@/lib/fechas";
import { generarRespaldo } from "@/lib/respaldo";
import { createClient } from "@/lib/supabase/server";

/** Descarga un Excel con todos los datos de la consulta (solo el médico). */
export async function GET() {
  const supabase = await createClient();
  const { data: sesion } = await supabase.auth.getClaims();
  const userId = sesion?.claims?.sub;
  if (!userId) return new Response("Inicia sesión", { status: 401 });

  // Con la verificación en dos pasos pendiente, esta consulta no devuelve nada.
  const { data: miembro } = await supabase
    .from("miembros")
    .select("rol, consulta:consultas(nombre)")
    .eq("id", userId)
    .maybeSingle();
  if (miembro?.rol !== "medico" || !miembro.consulta) return new Response("Solo para el médico", { status: 403 });

  const archivo = await generarRespaldo(supabase, miembro.consulta.nombre);
  return new Response(archivo, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="respaldo-agenda-med-${hoyEnChile()}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
