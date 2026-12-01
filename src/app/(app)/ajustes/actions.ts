"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { COOKIE_VISTA, esVista } from "@/lib/agenda";
import { obtenerSesion } from "@/lib/sesion";

export async function guardarVistaAgenda(vista: string) {
  await obtenerSesion();
  if (!esVista(vista)) return;
  (await cookies()).set(COOKIE_VISTA, vista, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
  refresh();
}
