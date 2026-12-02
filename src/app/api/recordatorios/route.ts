import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { correoRecordatorioCita } from "@/lib/correos/cita";
import { urlSitio } from "@/lib/correos/avisos";
import { componerRecordatorio } from "@/lib/recordatorios/plantilla";
import { correoConfigurado, enviarCorreo } from "@/lib/recordatorios/resend";
import type { Database } from "@/lib/supabase/database.types";

function autorizado(request: NextRequest, secreto: string): boolean {
  const recibido = Buffer.from(request.headers.get("authorization") ?? "");
  const esperado = Buffer.from(`Bearer ${secreto}`);
  return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Tarea diaria (Vercel Cron): envía los recordatorios de control que tocan hoy
 * y el recordatorio de cada cita de mañana (con enlace para confirmar asistencia).
 * Vercel llama con "Authorization: Bearer <CRON_SECRET>"; el mismo secreto
 * autoriza las funciones de la base de datos.
 */
export async function GET(request: NextRequest) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || !autorizado(request, secreto)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (!correoConfigurado()) {
    return NextResponse.json({ error: "Falta configurar RESEND_API_KEY" }, { status: 503 });
  }

  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { data: pendientes, error } = await supabase.rpc("recordatorios_pendientes", { p_token: secreto });
  if (error) {
    console.error("recordatorios_pendientes", error.message);
    return NextResponse.json({ error: "No se pudo leer la base de datos" }, { status: 500 });
  }

  let enviados = 0;
  const errores: string[] = [];
  for (const r of pendientes ?? []) {
    const correo = componerRecordatorio({
      pacienteNombres: r.paciente_nombres,
      fechaControl: r.fecha_control,
      citaInicio: r.cita_inicio,
      examenes: r.examenes,
      consulta: { nombre: r.consulta_nombre, telefono: r.consulta_telefono, direccion: r.consulta_direccion },
    });
    const resultado = await enviarCorreo({
      para: r.paciente_email,
      correo,
      nombreRemitente: r.consulta_nombre,
      responderA: r.consulta_email,
    });

    const { error: errorRegistro } = await supabase.rpc("registrar_recordatorio", {
      p_token: secreto,
      p_control_id: r.control_id,
      p_fecha_control: r.fecha_control,
      p_enviado: resultado.ok,
      p_detalle: resultado.ok ? null : resultado.error,
      p_proveedor_id: resultado.ok ? resultado.id : null,
    });
    if (errorRegistro) console.error("registrar_recordatorio", errorRegistro.message);

    if (resultado.ok) enviados++;
    else errores.push(resultado.error);
    // Resend permite pocas solicitudes por segundo en el plan gratuito.
    await esperar(600);
  }

  // Citas de mañana: recordatorio con enlace para confirmar asistencia.
  const { data: citas, error: errorCitas } = await supabase.rpc("avisos_cita_pendientes", { p_token: secreto });
  if (errorCitas) console.error("avisos_cita_pendientes", errorCitas.message);

  let citasEnviadas = 0;
  for (const c of citas ?? []) {
    // El enlace va solo en el correo; en la base queda su hash SHA-256.
    const enlace = c.estado === "agendada" ? randomBytes(24).toString("base64url") : null;
    const correo = correoRecordatorioCita({
      pacienteNombres: c.paciente_nombres,
      inicio: c.inicio,
      consulta: { nombre: c.consulta_nombre, telefono: c.consulta_telefono, direccion: c.consulta_direccion },
      urlConfirmar: enlace ? `${urlSitio()}/confirmar/${enlace}` : null,
    });
    const resultado = await enviarCorreo({
      para: c.paciente_email,
      correo,
      nombreRemitente: c.consulta_nombre,
      responderA: c.consulta_email,
    });
    const { error: errorRegistro } = await supabase.rpc("registrar_aviso_cita", {
      p_token: secreto,
      p_cita_id: c.cita_id,
      p_inicio: c.inicio,
      p_enviado: resultado.ok,
      p_detalle: resultado.ok ? null : resultado.error,
      p_proveedor_id: resultado.ok ? resultado.id : null,
      p_token_hash: resultado.ok && enlace ? createHash("sha256").update(enlace).digest("hex") : null,
    });
    if (errorRegistro) console.error("registrar_aviso_cita", errorRegistro.message);

    if (resultado.ok) citasEnviadas++;
    else errores.push(resultado.error);
    await esperar(600);
  }

  return NextResponse.json({
    revisados: (pendientes?.length ?? 0) + (citas?.length ?? 0),
    enviados: enviados + citasEnviadas,
    controles: enviados,
    citas: citasEnviadas,
    errores: errores.length,
  });
}
