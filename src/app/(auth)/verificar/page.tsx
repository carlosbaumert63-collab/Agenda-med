import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { cerrarSesion } from "../actions";
import { FormularioCodigo } from "./formulario-codigo";

export const metadata: Metadata = { title: "Verificación en dos pasos" };

/** Si la sesión ya no necesita código (o no tiene verificación), vuelve al inicio. */
async function SiNoHaceFalta() {
  await connection();
  const supabase = await createClient();
  const { data: faltaCodigo } = await supabase.rpc("necesita_codigo");
  if (!faltaCodigo) redirect("/");
  return null;
}

export default function PaginaVerificar() {
  return (
    <div className="space-y-5">
      <Suspense>
        <SiNoHaceFalta />
      </Suspense>
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Verificación en dos pasos</h2>
        <p className="mt-1 text-sm text-slate-600">
          Abre tu app de autenticación (Google Authenticator, Microsoft Authenticator u otra) y escribe el código de
          Agenda Med.
        </p>
      </div>
      <FormularioCodigo />
      <form action={cerrarSesion} className="border-t border-slate-100 pt-4 text-center">
        <button type="submit" className="text-sm font-medium text-slate-600 underline-offset-2 hover:underline">
          Cerrar sesión
        </button>
      </form>
      <p className="text-center text-xs text-slate-500">
        ¿Perdiste el teléfono? Usa la clave de respaldo que guardaste al activarla para configurar la app en otro
        teléfono.
      </p>
    </div>
  );
}
