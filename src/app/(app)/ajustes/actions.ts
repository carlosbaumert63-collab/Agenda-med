"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { COOKIE_VISTA, esVista } from "@/lib/agenda";
import type { EstadoFormulario } from "@/lib/formularios";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";

export async function guardarVistaAgenda(vista: string) {
  await obtenerSesion();
  if (!esVista(vista)) return;
  (await cookies()).set(COOKIE_VISTA, vista, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
  refresh();
}

export type InicioVerificacion = { factorId: string; qr: string; clave: string } | { error: string };

/** Paso 1: crea el factor TOTP y entrega el QR y la clave para la app de autenticación. */
export async function iniciarVerificacion(): Promise<InicioVerificacion> {
  await obtenerSesion();
  const supabase = await createClient();
  // Limpia intentos anteriores que quedaron sin confirmar.
  const { data: factores } = await supabase.auth.mfa.listFactors();
  for (const f of factores?.all ?? []) {
    if (f.factor_type === "totp" && f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Agenda Med" });
  if (error || !data) return { error: "No se pudo iniciar la activación. Intenta de nuevo." };
  const qr = data.totp.qr_code.startsWith("data:")
    ? data.totp.qr_code
    : `data:image/svg+xml;utf8,${encodeURIComponent(data.totp.qr_code)}`;
  return { factorId: data.id, qr, clave: data.totp.secret };
}

/** Paso 2: confirma con el primer código de la app. */
export async function confirmarVerificacion(
  factorId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await obtenerSesion();
  const codigo = String(formData.get("codigo") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(codigo)) return { errores: { codigo: "Escribe los 6 dígitos que muestra la app" } };
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: codigo });
  if (error) return { errores: { codigo: "Código incorrecto. Revisa que la hora del teléfono esté bien e intenta con el código actual." } };
  refresh();
  return { ok: "Verificación en dos pasos activada." };
}

export async function desactivarVerificacion() {
  await obtenerSesion();
  const supabase = await createClient();
  const { data: factores } = await supabase.auth.mfa.listFactors();
  for (const f of factores?.all ?? []) {
    if (f.factor_type === "totp") {
      const { error } = await supabase.auth.mfa.unenroll({ factorId: f.id });
      if (error) throw new Error("No se pudo desactivar. Cierra sesión, vuelve a entrar e intenta de nuevo.");
    }
  }
  refresh();
}
