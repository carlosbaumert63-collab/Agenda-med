/**
 * Traduce la respuesta de error de Resend a un mensaje en español que el
 * médico pueda entender (se muestra en pantalla y queda en el historial).
 */
export function explicarErrorResend(status: number, cuerpo: { name?: string; message?: string }): string {
  const mensaje = cuerpo.message ?? "";
  const nombre = cuerpo.name ?? "";
  if (/testing emails to your own email/i.test(mensaje)) {
    const dueno = mensaje.match(/own email address \(([^)\s]+)\)/i)?.[1];
    return (
      "Resend está en modo prueba: solo puede enviar al correo con que se creó la cuenta de Resend" +
      (dueno ? ` (${dueno})` : "") +
      ". Para escribir a otros correos hay que verificar un dominio propio."
    );
  }
  if (nombre === "missing_api_key" || nombre === "invalid_api_key" || status === 401 || /api key/i.test(mensaje)) {
    return "La llave de Resend no es válida. Revísala en Vercel (variable RESEND_API_KEY).";
  }
  if (nombre === "invalid_from_address" || /domain is not verified/i.test(mensaje)) {
    return "El remitente no está autorizado: el dominio aún no está verificado en Resend.";
  }
  if (nombre === "daily_quota_exceeded" || nombre === "monthly_quota_exceeded") {
    return "Se alcanzó el límite de correos del plan gratuito de Resend.";
  }
  if (status === 429) return "Demasiados envíos seguidos. Intenta de nuevo en un minuto.";
  if (status === 422 || nombre === "validation_error") {
    return `Resend rechazó el correo: ${mensaje || "datos no válidos"}.`;
  }
  if (status >= 500) return "Resend no está respondiendo. Intenta más tarde.";
  return mensaje || `Resend respondió ${status}`;
}
