"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { hoyEnChile, sumarDias } from "@/lib/fechas";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { ESPECIALIDADES, PREVISIONES_ATENCION } from "@/lib/portal";
import { componerRecordatorio } from "@/lib/recordatorios/plantilla";
import { correoConfigurado, enviarCorreo } from "@/lib/recordatorios/resend";

const ERROR_GENERICO = "No se pudo guardar. Revisa tu conexión e intenta de nuevo.";
const uuid = z.uuid();

const esquemaConsulta = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre").max(120, "Máximo 120 caracteres"),
  telefono: z
    .string()
    .trim()
    .max(30, "Máximo 30 caracteres")
    .transform((v) => (v ? v : null)),
  direccion: z
    .string()
    .trim()
    .max(200, "Máximo 200 caracteres")
    .transform((v) => (v ? v : null)),
  email_contacto: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === "" || z.email().safeParse(v).success, "Correo no válido")
    .transform((v) => (v ? v : null)),
  recordatorios_activos: z
    .literal("on")
    .optional()
    .transform((v) => v === "on"),
});

export async function guardarConsulta(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerSesionMedico();
  const valores = valoresDe(formData);
  const datos = esquemaConsulta.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const supabase = await createClient();
  const { error } = await supabase.from("consultas").update(datos.data).eq("id", sesion.consulta.id);
  if (error) return { error: ERROR_GENERICO, valores };

  refresh();
  return { ok: "Datos guardados.", valores };
}

const esquemaPrueba = z.object({
  destino: z.string().trim().toLowerCase().pipe(z.email("Escribe un correo válido")),
});

export async function enviarCorreoPrueba(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerSesionMedico();
  const valores = valoresDe(formData);
  const datos = esquemaPrueba.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };
  const { destino } = datos.data;

  if (!correoConfigurado()) {
    return { error: "El servicio de correos aún no está configurado: falta la llave de Resend en Vercel.", valores };
  }
  const supabase = await createClient();
  const { data: consulta } = await supabase
    .from("consultas")
    .select("nombre, telefono, direccion, email_contacto")
    .eq("id", sesion.consulta.id)
    .single();
  if (!consulta) return { error: ERROR_GENERICO, valores };

  const correo = componerRecordatorio({
    pacienteNombres: "Paciente de ejemplo",
    fechaControl: sumarDias(hoyEnChile(), 7),
    citaInicio: null,
    examenes: "Hemograma, perfil hepático, creatinina",
    consulta,
  });
  const resultado = await enviarCorreo({
    para: destino,
    correo: { ...correo, asunto: `[Prueba] ${correo.asunto}` },
    nombreRemitente: consulta.nombre,
    responderA: consulta.email_contacto ?? sesion.email,
  });
  if (!resultado.ok) return { error: `No se pudo enviar. ${resultado.error}`, valores };
  return { ok: `Enviado. Revisa ${destino} en unos minutos (también la carpeta de spam).`, valores };
}

export async function invitarSecretaria(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerSesionMedico();
  const valores = valoresDe(formData);
  const datos = z
    .object({ email: z.string().trim().toLowerCase().pipe(z.email("Escribe un correo válido")) })
    .safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const { email } = datos.data;
  if (email === sesion.email) {
    return { errores: { email: "Ese es tu propio correo." }, valores };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("invitaciones").insert({ email, rol: "secretaria" });
  if (error) {
    if (error.code === "23505") {
      return { errores: { email: "Ya invitaste a este correo." }, valores };
    }
    return { error: ERROR_GENERICO, valores };
  }

  refresh();
  return { ok: email };
}

export async function anularInvitacion(id: string) {
  await obtenerSesionMedico();
  if (!uuid.safeParse(id).success) return;
  const supabase = await createClient();
  await supabase.from("invitaciones").delete().eq("id", id);
  refresh();
}

export async function quitarAcceso(miembroId: string) {
  const sesion = await obtenerSesionMedico();
  if (!uuid.safeParse(miembroId).success || miembroId === sesion.userId) return;
  const supabase = await createClient();
  await supabase.from("miembros").delete().eq("id", miembroId);
  refresh();
}

const esquemaPerfil = z
  .object({
    visible_en_buscador: z
      .literal("on")
      .optional()
      .transform((v) => v === "on"),
    especialidad: z
      .union([z.literal(""), z.enum(ESPECIALIDADES, { message: "Elige una especialidad de la lista" })])
      .transform((v) => (v === "" ? null : v)),
    comuna: z
      .string()
      .trim()
      .max(80, "Máximo 80 caracteres")
      .transform((v) => (v ? v : null)),
    valor_consulta: z
      .string()
      .trim()
      .transform((v) => v.replace(/[$.\s]/g, ""))
      .refine((v) => v === "" || /^\d{1,8}$/.test(v), "Escribe el valor en pesos, solo números")
      .transform((v) => (v === "" ? null : Number(v))),
  })
  .refine((d) => !d.visible_en_buscador || d.especialidad, {
    path: ["especialidad"],
    message: "Elige tu especialidad para aparecer en el buscador",
  });

export async function guardarPerfilBuscador(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerSesionMedico();
  const previsiones = PREVISIONES_ATENCION.filter((p) => formData.getAll("previsiones").includes(p));
  const valores = { ...valoresDe(formData), previsiones: previsiones.join(",") };
  const datos = esquemaPerfil.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const supabase = await createClient();
  const { error } = await supabase
    .from("consultas")
    .update({ ...datos.data, previsiones })
    .eq("id", sesion.consulta.id);
  if (error) return { error: ERROR_GENERICO, valores };

  refresh();
  return {
    ok: datos.data.visible_en_buscador ? "Guardado. Ya apareces en el buscador." : "Guardado. No apareces en el buscador.",
    valores,
  };
}
