import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { Cargando, Tarjeta, clasesBotonSecundario } from "@/components/ui";
import { COOKIE_VISTA, esVista } from "@/lib/agenda";
import { obtenerSesion } from "@/lib/sesion";
import { cerrarSesion } from "../../(auth)/actions";
import { SelectorTema } from "@/components/selector-tema";
import { SelectorVista } from "./selectores";
import { VerificacionDosPasos } from "./verificacion";
import { createClient } from "@/lib/supabase/server";
import { TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Ajustes" };

async function Contenido() {
  const sesion = await obtenerSesion();
  const guardada = (await cookies()).get(COOKIE_VISTA)?.value;
  const vista = esVista(guardada) ? guardada : "dia";
  const supabase = await createClient();
  const { data: factores } = await supabase.auth.mfa.listFactors();
  const verificacionActiva = Boolean(factores?.totp?.length);

  return (
    <>
      <Tarjeta titulo="Apariencia">
        <SelectorTema />
        <p className="mt-2 text-sm text-slate-500">
          «Automático» sigue el modo claro u oscuro de tu teléfono o computador. Se guarda en este dispositivo.
        </p>
      </Tarjeta>

      <Tarjeta titulo="Agenda">
        <p className="mb-3 text-sm font-medium text-slate-700">Vista al abrir la agenda</p>
        <SelectorVista inicial={vista} />
      </Tarjeta>

      <Tarjeta titulo="Verificación en dos pasos">
        <VerificacionDosPasos activada={verificacionActiva} />
      </Tarjeta>

      <Tarjeta titulo="Mi cuenta">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Nombre</dt>
            <dd className="text-right font-medium text-slate-900">{sesion.nombre}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Correo</dt>
            <dd className="break-all text-right font-medium text-slate-900">{sesion.email}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Rol</dt>
            <dd className="font-medium text-slate-900">{sesion.esMedico ? "Médico" : "Secretaria"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Consulta</dt>
            <dd className="text-right font-medium text-slate-900">{sesion.consulta.nombre}</dd>
          </div>
        </dl>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 pt-4 text-sm">
          <a href="/terminos" target="_blank" rel="noopener" className="font-medium text-marca-700 hover:underline">
            Términos de uso
          </a>
          <a href="/privacidad" target="_blank" rel="noopener" className="font-medium text-marca-700 hover:underline">
            Política de privacidad
          </a>
        </p>
        <form action={cerrarSesion} className="mt-4 border-t border-slate-100 pt-4">
          <button type="submit" className={`${clasesBotonSecundario} w-full`}>
            Cerrar sesión
          </button>
        </form>
      </Tarjeta>
    </>
  );
}

export default function PaginaAjustes() {
  return (
    <TransicionPagina>
      <div className="escalonado mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Ajustes</h1>
        <Suspense fallback={<Cargando />}>
          <Contenido />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
