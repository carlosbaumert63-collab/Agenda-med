"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { normalizarRut } from "@/lib/rut";
import { VERSION_LEGAL } from "@/lib/legal";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Escribe un correo válido"));

const esquemaLogin = z.object({
  email,
  password: z.string().min(1, "Escribe tu contraseña"),
});

const password = z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(72);
const nombreCompleto = z.string().trim().min(3, "Escribe tu nombre completo").max(120);

const esquemaRegistro = z.discriminatedUnion("modo", [
  z.object({
    modo: z.literal("medico"),
    nombre_completo: nombreCompleto,
    nombre_consulta: z.string().trim().min(1, "Escribe el nombre de tu consulta").max(120, "Máximo 120 caracteres"),
    email,
    password,
  }),
  z.object({ modo: z.literal("invitacion"), nombre_completo: nombreCompleto, email, password }),
  z.object({
    modo: z.literal("paciente"),
    nombres: z.string().trim().min(1, "Escribe tus nombres").max(100),
    apellidos: z.string().trim().min(1, "Escribe tus apellidos").max(100),
    rut: z
      .string()
      .trim()
      .min(1, "Escribe tu RUT")
      .transform((v, ctx) => {
        const rut = normalizarRut(v);
        if (!rut) {
          ctx.addIssue({ code: "custom", message: "RUT no válido. Revisa el número y el dígito verificador." });
          return z.NEVER;
        }
        return rut;
      }),
    telefono: z.string().trim().max(30, "Máximo 30 caracteres").default(""),
    email,
    password,
  }),
]);

async function urlDelSitio() {
  const origen = (await headers()).get("origin");
  return origen ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function iniciarSesion(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(formData);
  delete valores.password;
  const datos = esquemaLogin.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(datos.data);

  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Primero confirma tu correo: revisa tu bandeja de entrada (y spam).", valores };
    }
    if (error.code === "invalid_credentials") {
      return { error: "Correo o contraseña incorrectos.", valores };
    }
    return { error: "No se pudo iniciar sesión. Intenta de nuevo en unos minutos.", valores };
  }

  if (data.user?.factors?.some((f) => f.status === "verified")) redirect("/verificar");
  redirect(data.user?.user_metadata?.modo === "paciente" ? "/portal" : "/agenda");
}

const esquemaCodigo = z.object({
  codigo: z
    .string()
    .transform((v) => v.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "Escribe los 6 dígitos que muestra la app")),
});

/** Segundo paso del inicio de sesión: el código de la app de autenticación. */
export async function verificarCodigo(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = esquemaCodigo.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error) };

  const supabase = await createClient();
  const { data: factores } = await supabase.auth.mfa.listFactors();
  const factor = factores?.totp?.[0];
  if (!factor) redirect("/");
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: datos.data.codigo });
  if (error) {
    return { errores: { codigo: "Código incorrecto o vencido. Escribe el código que muestra ahora la app." } };
  }
  redirect("/");
}

export async function registrarse(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(formData);
  delete valores.password;
  const datos = esquemaRegistro.safeParse(Object.fromEntries(formData));
  const aceptaTerminos = formData.get("acepta_terminos") === "on";
  if (!datos.success || !aceptaTerminos) {
    const errores = datos.success ? {} : erroresDe(datos.error);
    if (!aceptaTerminos) {
      errores.acepta_terminos = "Para crear tu cuenta debes aceptar los Términos de uso y la Política de privacidad.";
    }
    return { errores, valores };
  }

  const { modo, email, password } = datos.data;
  const metadatos =
    datos.data.modo === "paciente"
      ? {
          modo,
          nombres: datos.data.nombres,
          apellidos: datos.data.apellidos,
          nombre_completo: `${datos.data.nombres} ${datos.data.apellidos}`,
          rut: datos.data.rut,
          telefono: datos.data.telefono,
        }
      : datos.data.modo === "medico"
        ? { modo, nombre_completo: datos.data.nombre_completo, nombre_consulta: datos.data.nombre_consulta }
        : { modo, nombre_completo: datos.data.nombre_completo };
  // Queda registrada la versión de los documentos legales que aceptó y cuándo.
  const aceptacion = { terminos_version: VERSION_LEGAL, terminos_aceptados_at: new Date().toISOString() };
  const destino = modo === "paciente" ? "/portal" : "/agenda";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${await urlDelSitio()}/auth/confirm?next=${destino}`,
      data: { ...metadatos, ...aceptacion },
    },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return { error: "Ya existe una cuenta con este correo. Inicia sesión.", valores };
    }
    if (error.code === "weak_password") {
      return { errores: { password: "Esa contraseña es muy débil. Usa una más larga o distinta." }, valores };
    }
    if (error.code === "email_address_not_authorized") {
      return {
        error:
          "Versión de prueba: todavía no podemos enviar el correo de confirmación a esta dirección. Avísale al administrador de Agenda Med.",
        valores,
      };
    }
    if (error.code === "email_address_invalid") {
      return {
        errores: { email: "Ese correo no es válido o no puede recibir mensajes. Revisa que esté bien escrito." },
        valores,
      };
    }
    if (error.code === "over_email_send_rate_limit") {
      return { error: "Se enviaron demasiados correos. Espera unos minutos e intenta de nuevo.", valores };
    }
    if (modo === "paciente" && /database error/i.test(error.message)) {
      return {
        errores: { rut: "No se pudo crear la cuenta con este RUT. Puede que ya exista una cuenta con él." },
        valores,
      };
    }
    if (modo === "invitacion" && /database error/i.test(error.message)) {
      return {
        error:
          "No encontramos una invitación para este correo. Pide al médico que te invite desde «Consulta» usando exactamente este correo.",
        valores,
      };
    }
    return { error: "No se pudo crear la cuenta. Intenta de nuevo en unos minutos.", valores };
  }

  // Si el proyecto no exige confirmar el correo, la sesión ya viene iniciada.
  if (data.session) redirect(destino);

  return {
    ok: `Listo. Te enviamos un correo a ${email} para confirmar tu cuenta. Ábrelo y toca el enlace; después podrás entrar.`,
  };
}

export async function cerrarSesion() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
