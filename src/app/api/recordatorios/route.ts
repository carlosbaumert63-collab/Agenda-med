import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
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
 * Tarea diaria (Vercel Cron): envía los recordatorios de control que tocan hoy.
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

  return NextResponse.json({ revisados: pendientes?.length ?? 0, enviados, errores: errores.length });
}
