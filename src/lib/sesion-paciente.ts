import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export type SesionPaciente = {
  userId: string;
  email: string;
  nombres: string;
  apellidos: string;
  rut: string;
  telefono: string | null;
};

/**
 * Paciente actual. Redirige a /login si no hay sesión y a la agenda si quien
 * entra es médico o secretaria. Se ejecuta una sola vez por request.
 */
export const obtenerSesionPaciente = cache(async (): Promise<SesionPaciente> => {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: cuenta } = await supabase
    .from("cuentas_paciente")
    .select("nombres, apellidos, rut, telefono, email")
    .eq("id", userId)
    .maybeSingle();

  if (!cuenta) {
    const { data: miembro } = await supabase.from("miembros").select("id").eq("id", userId).maybeSingle();
    redirect(miembro ? "/agenda" : "/sin-acceso");
  }

  return { userId, ...cuenta };
});
