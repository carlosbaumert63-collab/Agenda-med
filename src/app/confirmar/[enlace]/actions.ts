"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { esEnlaceValido } from "./enlace";

/** El paciente confirma su hora desde el enlace del correo (sin iniciar sesión). */
export async function confirmarAsistencia(enlace: string): Promise<void> {
  if (!esEnlaceValido(enlace)) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("confirmar_asistencia_cita", { p_enlace: enlace });
  if (error) throw new Error("No se pudo confirmar la hora. Intenta de nuevo o llama a la consulta.");
  refresh();
}
