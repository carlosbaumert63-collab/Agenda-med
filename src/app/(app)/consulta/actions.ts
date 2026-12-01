"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { hoyEnChile, sumarDias } from "@/lib/fechas";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { ESPECIALIDADES, PREVISIONES_ATENCION } from "@/lib/portal";
import { normalizarRut } from "@/lib/rut";
import { componerRecordatorio } from "@/lib/recordatorios/plantilla";
import { correoConfigurado, enviarCorreo } from "@/lib/recordatorios/resend";
import { COLORES_CITA } from "@/lib/colores";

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

const esquemaDatosReceta = z.object({
  medico_rut: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null;
      const rut = normalizarRut(v);
      if (!rut) {
        ctx.addIssue({ code: "custom", message: "RUT no válido. Revisa el número y el dígito verificador." });
        return z.NEVER;
      }
      return rut;
    }),
  medico_registro: z
    .string()
    .trim()
    .max(30, "Máximo 30 caracteres")
    .transform((v) => (v ? v : null)),
  tamano_receta: z.enum(["carta", "media_carta"], { message: "Elige el tamaño" }),
});

export async function guardarDatosReceta(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerSesionMedico();
  const valores = valoresDe(formData);
  const datos = esquemaDatosReceta.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const supabase = await createClient();
  const { error } = await supabase.from("consultas").update(datos.data).eq("id", sesion.consulta.id);
  if (error) return { error: ERROR_GENERICO, valores };
  refresh();
  return { ok: "Datos guardados.", valores };
}

const MAXIMO_FIRMA = 1024 * 1024;

function tipoDeImagen(bytes: Uint8Array): "image/png" | "image/jpeg" | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  return null;
}

export async function subirFirma(_previo: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const sesion = await obtenerSesionMedico();
  const archivo = formData.get("firma");
  if (!(archivo instanceof File) || archivo.size === 0) return { errores: { firma: "Elige una imagen" } };
  if (archivo.size > MAXIMO_FIRMA) return { errores: { firma: "La imagen pesa más de 1 MB. Usa una más liviana." } };
  const bytes = new Uint8Array(await archivo.arrayBuffer());
  const tipo = tipoDeImagen(bytes);
  if (!tipo) return { errores: { firma: "Usa una imagen PNG o JPG." } };

  const supabase = await createClient();
  const { error } = await supabase.storage
    .from("firmas")
    .upload(`${sesion.consulta.id}/firma`, bytes, { upsert: true, contentType: tipo, cacheControl: "60" });
  if (error) return { error: "No se pudo subir la imagen. Intenta de nuevo." };
  await supabase
    .from("consultas")
    .update({ firma_actualizada_at: new Date().toISOString() })
    .eq("id", sesion.consulta.id);
  refresh();
  return { ok: "Firma guardada." };
}

export async function quitarFirma() {
  const sesion = await obtenerSesionMedico();
  const supabase = await createClient();
  await supabase.storage.from("firmas").remove([`${sesion.consulta.id}/firma`]);
  await supabase.from("consultas").update({ firma_actualizada_at: null }).eq("id", sesion.consulta.id);
  refresh();
}

const esquemaPlantilla = z.object({
  plantilla_examen_fisico: z.string().max(5000, "Máximo 5000 caracteres"),
});

/** Plantilla que aparece escrita en «Examen físico» al registrar una evolución. */
export async function guardarPlantillaExamen(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerSesionMedico();
  const valores = valoresDe(formData);
  const datos = esquemaPlantilla.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  // Vacía = sin plantilla (se guarda "" para no volver a la sugerida).
  const plantilla = datos.data.plantilla_examen_fisico.replace(/\r\n/g, "\n").replace(/\s+$/, "");
  const supabase = await createClient();
  const { error } = await supabase
    .from("consultas")
    .update({ plantilla_examen_fisico: plantilla })
    .eq("id", sesion.consulta.id);
  if (error) return { error: ERROR_GENERICO, valores };
  refresh();
  return { ok: plantilla ? "Plantilla guardada." : "Listo: el examen físico quedará en blanco.", valores };
}

/** Nombres de los colores de la agenda (por ejemplo, verde = «Primera consulta»). */
export async function guardarColores(_previo: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const sesion = await obtenerSesionMedico();
  const valores = valoresDe(formData);
  const etiquetas: Record<string, string> = {};
  const errores: Record<string, string> = {};
  for (const { clave } of COLORES_CITA) {
    const texto = String(formData.get(`color_${clave}`) ?? "").trim();
    if (texto.length > 40) errores[`color_${clave}`] = "Máximo 40 caracteres";
    else if (texto) etiquetas[clave] = texto;
  }
  if (Object.keys(errores).length) return { errores, valores };

  const supabase = await createClient();
  const { error } = await supabase
    .from("consultas")
    .update({ etiquetas_color: etiquetas })
    .eq("id", sesion.consulta.id);
  if (error) return { error: ERROR_GENERICO, valores };
  refresh();
  return { ok: "Colores guardados.", valores };
}
