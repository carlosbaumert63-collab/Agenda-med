import "server-only";
import { explicarErrorResend } from "./errores";
import type { Correo } from "./plantilla";

/** Remitente por defecto de Resend: solo entrega al correo dueño de la cuenta (modo prueba). */
const REMITENTE_PRUEBA = "onboarding@resend.dev";

/**
 * Llave de Resend. También se acepta RESENDS_API_KEY porque así quedó guardada
 * en Vercel (las variables "sensitive" no se pueden renombrar).
 */
function llaveResend(): string | undefined {
  return process.env.RESEND_API_KEY || process.env.RESENDS_API_KEY || undefined;
}

export function correoConfigurado(): boolean {
  return Boolean(llaveResend());
}

export function remitenteActual(): string {
  return process.env.RECORDATORIOS_REMITENTE || REMITENTE_PRUEBA;
}

export function enModoPrueba(): boolean {
  return remitenteActual() === REMITENTE_PRUEBA;
}

/** Nombre visible del remitente, sin caracteres que rompan el encabezado. */
function nombreSeguro(nombre: string): string {
  return nombre.replace(/["<>\r\n\\]/g, "").trim().slice(0, 80) || "Agenda Med";
}

export type ResultadoEnvio = { ok: true; id: string } | { ok: false; error: string };

export async function enviarCorreo({
  para,
  correo,
  nombreRemitente,
  responderA,
}: {
  para: string;
  correo: Correo;
  nombreRemitente: string;
  responderA?: string | null;
}): Promise<ResultadoEnvio> {
  const llave = llaveResend();
  if (!llave) return { ok: false, error: "Falta configurar RESEND_API_KEY" };

  const base = process.env.RESEND_API_URL || "https://api.resend.com";
  try {
    const respuesta = await fetch(`${base}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${llave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `"${nombreSeguro(nombreRemitente)}" <${remitenteActual()}>`,
        to: [para],
        subject: correo.asunto,
        html: correo.html,
        text: correo.texto,
        ...(responderA ? { reply_to: responderA } : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const cuerpo = (await respuesta.json().catch(() => ({}))) as { id?: string; name?: string; message?: string };
    if (!respuesta.ok || !cuerpo.id) {
      return { ok: false, error: explicarErrorResend(respuesta.status, cuerpo) };
    }
    return { ok: true, id: cuerpo.id };
  } catch (e) {
    const tiempoAgotado = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return {
      ok: false,
      error: tiempoAgotado ? "Resend tardó demasiado en responder." : "Error de red al conectar con Resend.",
    };
  }
}
