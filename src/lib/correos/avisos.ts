import "server-only";
import { createClient } from "@supabase/supabase-js";
import { correoNuevaSolicitud, correoSolicitudAceptada, correoSolicitudRechazada } from "@/lib/correos/solicitudes";
import { correoConfigurado, enviarCorreo } from "@/lib/recordatorios/resend";
import type { Database } from "@/lib/supabase/database.types";

export function urlSitio(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://agenda-med.vercel.app").replace(/\/$/, "");
}

/**
 * Avisa por correo al médico que llegó una solicitud de hora. Se llama después
 * de responder al paciente; si falla, la solicitud igual queda en la app.
 * El correo del médico solo se puede leer con el token del servidor.
 */
export async function avisarNuevaSolicitud(solicitudId: string): Promise<void> {
  const token = process.env.CRON_SECRET;
  if (!token || !correoConfigurado()) return;

  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data, error } = await supabase.rpc("aviso_nueva_solicitud", { p_token: token, p_solicitud: solicitudId });
  const fila = data?.[0];
  if (error || !fila?.email_aviso) {
    if (error) console.error("aviso_nueva_solicitud", error.message);
    return;
  }

  const resultado = await enviarCorreo({
    para: fila.email_aviso,
    correo: correoNuevaSolicitud({
      consultaNombre: fila.consulta_nombre,
      pacienteNombre: fila.paciente_nombre,
      motivo: fila.motivo,
      dias: fila.dias,
      franja: fila.franja,
      comentario: fila.comentario,
      url: `${urlSitio()}/solicitudes/${solicitudId}`,
    }),
    nombreRemitente: "Agenda Med",
  });
  if (!resultado.ok) console.error("aviso_nueva_solicitud", resultado.error);
}

type DatosRespuesta = {
  pacienteEmail: string;
  pacienteNombres: string;
  medicoNombre: string;
  consultaNombre: string;
  direccion: string | null;
  telefono: string | null;
  responderA: string | null;
  mensaje: string | null;
};

/** Avisa al paciente que su hora quedó confirmada. */
export async function avisarSolicitudAceptada(d: DatosRespuesta & { inicio: string }): Promise<void> {
  if (!correoConfigurado()) return;
  const resultado = await enviarCorreo({
    para: d.pacienteEmail,
    correo: correoSolicitudAceptada({ ...d, url: `${urlSitio()}/portal/horas` }),
    nombreRemitente: d.consultaNombre,
    responderA: d.responderA,
  });
  if (!resultado.ok) console.error("aviso_solicitud_aceptada", resultado.error);
}

/** Avisa al paciente que su solicitud no se pudo agendar. */
export async function avisarSolicitudRechazada(d: DatosRespuesta): Promise<void> {
  if (!correoConfigurado()) return;
  const resultado = await enviarCorreo({
    para: d.pacienteEmail,
    correo: correoSolicitudRechazada({ ...d, url: `${urlSitio()}/portal` }),
    nombreRemitente: d.consultaNombre,
    responderA: d.responderA,
  });
  if (!resultado.ok) console.error("aviso_solicitud_rechazada", resultado.error);
}
