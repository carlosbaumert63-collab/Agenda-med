"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Escribe un correo válido"));

const esquemaLogin = z.object({
  email,
  password: z.string().min(1, "Escribe tu contraseña"),
});

const esquemaRegistro = z
  .object({
    modo: z.enum(["medico", "invitacion"]),
    nombre_completo: z.string().trim().min(3, "Escribe tu nombre completo").max(120),
    nombre_consulta: z.string().trim().max(120, "Máximo 120 caracteres").optional(),
    email,
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(72),
  })
  .refine((d) => d.modo !== "medico" || (d.nombre_consulta ?? "").length > 0, {
    path: ["nombre_consulta"],
    message: "Escribe el nombre de tu consulta",
  });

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
  const { error } = await supabase.auth.signInWithPassword(datos.data);

  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Primero confirma tu correo: revisa tu bandeja de entrada (y spam).", valores };
    }
    if (error.code === "invalid_credentials") {
      return { error: "Correo o contraseña incorrectos.", valores };
    }
    return { error: "No se pudo iniciar sesión. Intenta de nuevo en unos minutos.", valores };
  }

  redirect("/pacientes");
}

export async function registrarse(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(formData);
  delete valores.password;
  const datos = esquemaRegistro.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const { modo, nombre_completo, nombre_consulta, email, password } = datos.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${await urlDelSitio()}/auth/confirm?next=/pacientes`,
      data: {
        modo,
        nombre_completo,
        ...(modo === "medico" ? { nombre_consulta } : {}),
      },
    },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return { error: "Ya existe una cuenta con este correo. Inicia sesión.", valores };
    }
    if (error.code === "weak_password") {
      return { errores: { password: "Esa contraseña es muy débil. Usa una más larga o distinta." }, valores };
    }
    if (error.code === "over_email_send_rate_limit") {
      return { error: "Se enviaron demasiados correos. Espera unos minutos e intenta de nuevo.", valores };
    }
    if (modo === "invitacion" && /database error/i.test(error.message)) {
      return {
        error:
          "No encontramos una invitación para este correo. Pide al médico que te invite desde «Equipo» usando exactamente este correo.",
        valores,
      };
    }
    return { error: "No se pudo crear la cuenta. Intenta de nuevo en unos minutos.", valores };
  }

  // Si el proyecto no exige confirmar el correo, la sesión ya viene iniciada.
  if (data.session) redirect("/pacientes");

  return {
    ok: `Listo. Te enviamos un correo a ${email} para confirmar tu cuenta. Ábrelo y toca el enlace; después podrás entrar.`,
  };
}

export async function cerrarSesion() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
