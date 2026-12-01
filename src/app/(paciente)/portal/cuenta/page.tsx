import type { Metadata } from "next";
import { Suspense } from "react";
import { SelectorTema } from "@/components/selector-tema";
import { TransicionPagina } from "@/components/transicion";
import { Cargando, Tarjeta, clasesBotonSecundario } from "@/components/ui";
import { formatearRut } from "@/lib/rut";
import { obtenerSesionPaciente } from "@/lib/sesion-paciente";
import { cerrarSesion } from "../../../(auth)/actions";

export const metadata: Metadata = { title: "Mi cuenta" };

async function Contenido() {
  const sesion = await obtenerSesionPaciente();
  const filas: [string, string][] = [
    ["Nombre", `${sesion.nombres} ${sesion.apellidos}`],
    ["RUT", formatearRut(sesion.rut)],
    ["Correo", sesion.email],
    ["Teléfono", sesion.telefono ?? "—"],
  ];
  return (
    <>
      <Tarjeta titulo="Mis datos">
        <dl className="space-y-2 text-sm">
          {filas.map(([etiqueta, valor]) => (
            <div key={etiqueta} className="flex justify-between gap-4">
              <dt className="text-slate-500">{etiqueta}</dt>
              <dd className="break-all text-right font-medium text-slate-900">{valor}</dd>
            </div>
          ))}
        </dl>
        <form action={cerrarSesion} className="mt-4 border-t border-slate-100 pt-4">
          <button type="submit" className={`${clasesBotonSecundario} w-full`}>
            Cerrar sesión
          </button>
        </form>
      </Tarjeta>

      <Tarjeta titulo="Apariencia">
        <SelectorTema />
      </Tarjeta>

      <p className="px-1 text-sm text-slate-500">
        Agenda Med está en versión de prueba. Tus datos solo se comparten con los médicos a los que les pides hora.
      </p>
    </>
  );
}

export default function PaginaCuenta() {
  return (
    <TransicionPagina>
      <div className="escalonado mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Mi cuenta</h1>
        <Suspense fallback={<Cargando />}>
          <Contenido />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
