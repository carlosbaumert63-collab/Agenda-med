import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Solicitudes de hora sin responder de la consulta actual (una vez por request). */
export const contarSolicitudesPendientes = cache(async (): Promise<number> => {
  // Se lee al momento del request, nunca durante el prerender.
  await connection();
  const supabase = await createClient();
  const { count } = await supabase
    .from("solicitudes")
    .select("id", { count: "exact", head: true })
    .eq("estado", "pendiente");
  return count ?? 0;
});
