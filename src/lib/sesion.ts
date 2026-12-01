import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/lib/supabase/database.types";

export type Sesion = {
  userId: string;
  email: string;
  nombre: string;
  rol: Enums<"rol_miembro">;
  esMedico: boolean;
  consulta: { id: string; nombre: string };
};

/**
 * Usuario actual con su rol y consulta. Redirige a /login si no hay sesión,
 * a /portal si es un paciente y a /sin-acceso si ya no pertenece a ninguna
 * consulta.
 * Se ejecuta una sola vez por request (React cache).
 */
export const obtenerSesion = cache(async (): Promise<Sesion> => {
  // La sesión siempre se lee al momento del request (Supabase revisa la hora
  // de expiración del token), nunca durante el prerender.
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: miembro } = await supabase
    .from("miembros")
    .select("rol, nombre_completo, email, consulta:consultas(id, nombre)")
    .eq("id", userId)
    .maybeSingle();

  if (!miembro?.consulta) {
    // Con verificación en dos pasos activada, la base de datos no muestra nada
    // de la consulta hasta ingresar el código.
    const { data: faltaCodigo } = await supabase.rpc("necesita_codigo");
    if (faltaCodigo) redirect("/verificar");
    // Los pacientes tienen su propia sección.
    const { data: cuenta } = await supabase.from("cuentas_paciente").select("id").eq("id", userId).maybeSingle();
    redirect(cuenta ? "/portal" : "/sin-acceso");
  }

  return {
    userId,
    email: miembro.email,
    nombre: miembro.nombre_completo,
    rol: miembro.rol,
    esMedico: miembro.rol === "medico",
    consulta: miembro.consulta,
  };
});

/** Igual que obtenerSesion, pero solo deja pasar al médico. */
export async function obtenerSesionMedico(): Promise<Sesion> {
  const sesion = await obtenerSesion();
  if (!sesion.esMedico) notFound();
  return sesion;
}
