import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { ATRAS, TransicionPagina } from "@/components/transicion";
import { Cargando, Tarjeta } from "@/components/ui";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { eliminarPlantilla, guardarPlantilla } from "./actions";
import { FormularioPlantilla } from "./formulario-plantilla";

export const metadata: Metadata = { title: "Plantillas de exámenes" };

async function Lista() {
  await obtenerSesionMedico();
  const supabase = await createClient();
  const { data: plantillas } = await supabase
    .from("plantillas_examenes")
    .select("id, medicamento, examenes, cada_meses")
    .order("medicamento");

  return (
    <>
      <Tarjeta titulo="Agregar plantilla">
        <FormularioPlantilla accion={guardarPlantilla.bind(null, null)} nueva />
      </Tarjeta>
      <Tarjeta titulo={`Plantillas (${plantillas?.length ?? 0})`}>
        {plantillas?.length ? (
          <ul className="divide-y divide-slate-100">
            {plantillas.map((p) => (
              <li key={p.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
                <FormularioPlantilla accion={guardarPlantilla.bind(null, p.id)} inicial={p} />
                <div className="flex justify-end">
                  <BotonConfirmar
                    accion={eliminarPlantilla.bind(null, p.id)}
                    pregunta={`¿Eliminar la plantilla de ${p.medicamento}?`}
                  >
                    Eliminar
                  </BotonConfirmar>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">No hay plantillas.</p>
        )}
      </Tarjeta>
    </>
  );
}

export default function PaginaPlantillas() {
  return (
    <TransicionPagina>
      <div className="escalonado mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
        <Link transitionTypes={ATRAS} href="/consulta" className="text-sm font-medium text-marca-700">
          ‹ Consulta
        </Link>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Plantillas de exámenes</h1>
          <p className="text-sm text-slate-500">
            Al recetar un medicamento con plantilla, la app sugiere sus exámenes para el próximo control. Son
            sugerencias iniciales: revísalas y ajústalas a tu criterio.
          </p>
        </div>
        <Suspense fallback={<Cargando />}>
          <Lista />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
