"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { avisarNuevaSolicitud } from "@/lib/correos/avisos";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { DIAS_SEMANA } from "@/lib/portal";
import { obtenerSesionPaciente } from "@/lib/sesion-paciente";
import { createClient } from "@/lib/supabase/server";

const ERROR_GENERICO = "No se pudo enviar la solicitud. Revisa tu conexión e intenta de nuevo.";
const uuid = z.uuid();
const DIAS_VALIDOS: readonly string[] = DIAS_SEMANA.map((d) => d.valor);

const esquemaSolicitud = z.object({
  motivo: z.string().trim().min(3, "Cuéntanos brevemente el motivo").max(200, "Máximo 200 caracteres"),
  franja: z.enum(["manana", "tarde", "cualquiera"], { message: "Elige un horario" }),
  comentario: z.string().trim().max(500, "Máximo 500 caracteres").default(""),
  acepta_recordatorios: z
    .literal("on")
    .optional()
    .transform((v) => v === "on"),
  autoriza_datos: z.literal("on", { message: "Necesitamos tu autorización para enviar la solicitud" }),
});

export async function pedirHora(
  consultaId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await obtenerSesionPaciente();
  if (!uuid.safeParse(consultaId).success) return { error: ERROR_GENERICO };

  const dias = formData
    .getAll("dias")
    .filter((d): d is string => typeof d === "string" && DIAS_VALIDOS.includes(d));
  const valores = { ...valoresDe(formData), dias: dias.join(",") };
  const datos = esquemaSolicitud.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const supabase = await createClient();
  const { data: solicitudId, error } = await supabase.rpc("pedir_hora", {
    p_consulta: consultaId,
    p_motivo: datos.data.motivo,
    p_dias: dias,
    p_franja: datos.data.franja,
    p_comentario: datos.data.comentario || null,
    p_acepta_recordatorios: datos.data.acepta_recordatorios,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Ya tienes una solicitud pendiente con este médico. Revisa «Mis horas».", valores };
    }
    if (error.message.includes("DEMASIADAS_SOLICITUDES")) {
      return { error: "Hiciste muchas solicitudes hoy. Intenta de nuevo mañana.", valores };
    }
    if (error.message.includes("MEDICO_NO_DISPONIBLE")) {
      return { error: "Este médico ya no recibe solicitudes por Agenda Med.", valores };
    }
    return { error: ERROR_GENERICO, valores };
  }

  // El aviso al médico sale después de responder, para no hacer esperar al paciente.
  after(() => avisarNuevaSolicitud(solicitudId));
  redirect("/portal/horas?enviada=1");
}

export async function cancelarSolicitud(solicitudId: string) {
  await obtenerSesionPaciente();
  if (!uuid.safeParse(solicitudId).success) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancelar_solicitud", { p_solicitud: solicitudId });
  if (error) throw new Error("No se pudo cancelar la solicitud.");
  refresh();
}
