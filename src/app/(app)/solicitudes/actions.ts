"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { buscarChoque } from "@/lib/citas";
import { avisarSolicitudAceptada, avisarSolicitudRechazada } from "@/lib/correos/avisos";
import { esFecha, esHora, horaEnChile, horaFin, momentoChile } from "@/lib/fechas";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { obtenerSesion, type Sesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";

const ERROR_GENERICO = "No se pudo guardar. Revisa tu conexión e intenta de nuevo.";
const uuid = z.uuid();
const respuesta = z.string().trim().max(500, "Máximo 500 caracteres").default("");

const esquemaAceptar = z.object({
  fecha: z.string().refine(esFecha, "Elige una fecha válida"),
  hora: z.string().refine(esHora, "Elige una hora válida"),
  duracion_min: z.coerce
    .number({ message: "Duración no válida" })
    .int()
    .min(5, "Duración no válida")
    .max(480, "Duración no válida"),
  respuesta,
  forzar: z.literal("on").optional(),
});

function mensajeError(mensaje: string) {
  if (mensaje.includes("YA_RESPONDIDA")) return "Esta solicitud ya fue respondida.";
  if (mensaje.includes("NO_ENCONTRADA")) return "No se encontró la solicitud.";
  return ERROR_GENERICO;
}

/** Datos para el correo al paciente (los lee el médico o la secretaria con sus permisos). */
async function datosAviso(supabase: Awaited<ReturnType<typeof createClient>>, sesion: Sesion, solicitudId: string) {
  const [{ data: sol }, { data: consulta }, { data: medico }] = await Promise.all([
    supabase
      .from("solicitudes")
      .select("respuesta, cuenta:cuentas_paciente(nombres, email)")
      .eq("id", solicitudId)
      .single(),
    supabase
      .from("consultas")
      .select("nombre, direccion, telefono, email_contacto")
      .eq("id", sesion.consulta.id)
      .single(),
    supabase
      .from("miembros")
      .select("nombre_completo, email")
      .eq("rol", "medico")
      .order("created_at")
      .limit(1)
      .maybeSingle(),
  ]);
  if (!sol?.cuenta || !consulta) return null;
  return {
    pacienteEmail: sol.cuenta.email,
    pacienteNombres: sol.cuenta.nombres,
    medicoNombre: medico?.nombre_completo ?? consulta.nombre,
    consultaNombre: consulta.nombre,
    direccion: consulta.direccion,
    telefono: consulta.telefono,
    responderA: consulta.email_contacto ?? medico?.email ?? null,
    mensaje: sol.respuesta,
  };
}

export async function aceptarSolicitud(
  solicitudId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerSesion();
  if (!uuid.safeParse(solicitudId).success) return { error: ERROR_GENERICO };
  const valores = valoresDe(formData);
  const datos = esquemaAceptar.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const { fecha, hora, duracion_min, forzar } = datos.data;
  const supabase = await createClient();

  if (!forzar) {
    const choque = await buscarChoque(supabase, fecha, hora, duracion_min, null);
    if (choque) {
      const nombre = choque.paciente ? `${choque.paciente.nombres} ${choque.paciente.apellidos}` : "otro paciente";
      return {
        advertencia: `A esa hora ya hay una cita: ${nombre}, ${horaEnChile(choque.inicio)}–${horaFin(
          choque.inicio,
          choque.duracion_min,
        )}.`,
        valores,
      };
    }
  }

  const { data: citaId, error } = await supabase.rpc("aceptar_solicitud", {
    p_solicitud: solicitudId,
    p_inicio: momentoChile(fecha, hora),
    p_duracion: duracion_min,
    p_respuesta: datos.data.respuesta || null,
  });
  if (error) return { error: mensajeError(error.message), valores };

  const [aviso, { data: cita }] = await Promise.all([
    datosAviso(supabase, sesion, solicitudId),
    supabase.from("citas").select("inicio").eq("id", citaId).single(),
  ]);
  if (aviso && cita) after(() => avisarSolicitudAceptada({ ...aviso, inicio: cita.inicio }));
  // Actualiza también el contador de la pestaña «Solicitudes».
  refresh();
  redirect(`/solicitudes?listo=aceptada&dia=${fecha}`);
}

const esquemaRechazar = z.object({ respuesta });

export async function rechazarSolicitud(
  solicitudId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerSesion();
  if (!uuid.safeParse(solicitudId).success) return { error: ERROR_GENERICO };
  const valores = valoresDe(formData);
  const datos = esquemaRechazar.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const supabase = await createClient();
  const { error } = await supabase.rpc("rechazar_solicitud", {
    p_solicitud: solicitudId,
    p_respuesta: datos.data.respuesta || null,
  });
  if (error) return { error: mensajeError(error.message), valores };

  const aviso = await datosAviso(supabase, sesion, solicitudId);
  if (aviso) after(() => avisarSolicitudRechazada(aviso));
  refresh();
  redirect("/solicitudes?listo=rechazada");
}
