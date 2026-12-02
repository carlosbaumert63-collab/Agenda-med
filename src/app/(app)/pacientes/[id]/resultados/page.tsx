import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { GraficoEvolucion } from "@/components/grafico-evolucion";
import { ADELANTE, ATRAS, TransicionPagina } from "@/components/transicion";
import { Aviso, Cargando, Tarjeta, clasesBoton } from "@/components/ui";
import { agruparResultados, formatearValor } from "@/lib/examenes";
import { formatearFecha } from "@/lib/fechas";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { eliminarResultado } from "./actions";

export const metadata: Metadata = { title: "Resultados de exámenes" };

async function Contenido({
  params,
  searchParams,
}: {
  params: PageProps<"/pacientes/[id]/resultados">["params"];
  searchParams: PageProps<"/pacientes/[id]/resultados">["searchParams"];
}) {
  const [{ id }, { examen, guardado }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  await obtenerSesionMedico();
  const supabase = await createClient();
  const [{ data: p }, { data: filas }] = await Promise.all([
    supabase.from("pacientes").select("id, nombres, apellidos").eq("id", id).maybeSingle(),
    supabase.from("resultados_examenes").select("id, fecha, examen, valor, unidad").eq("paciente_id", id),
  ]);
  if (!p) notFound();

  const grupos = agruparResultados(filas ?? []);
  const elegido = grupos.find((g) => g.clave === examen) ?? grupos[0];

  return (
    <>
      <Link transitionTypes={ATRAS} href={`/pacientes/${p.id}`} className="text-sm font-medium text-marca-700">
        ‹ Ficha del paciente
      </Link>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Resultados de exámenes</h1>
          <p className="text-slate-500">
            {p.nombres} {p.apellidos}
          </p>
        </div>
        <Link
          transitionTypes={ADELANTE}
          href={`/pacientes/${p.id}/resultados/nuevo`}
          className={`${clasesBoton} shrink-0 px-3 py-2 text-sm`}
        >
          + Registrar
        </Link>
      </div>

      {typeof guardado === "string" && (
        <Aviso tipo="ok">{guardado === "1" ? "Resultado guardado." : `${guardado} resultados guardados.`}</Aviso>
      )}

      {!elegido ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-superficie px-6 py-12 text-center">
          <p className="font-semibold text-slate-900">Aún no hay resultados</p>
          <p className="mt-1 text-sm text-slate-500">
            Registra los valores de sus exámenes para ver cómo cambian de un control a otro.
          </p>
        </div>
      ) : (
        <>
          <nav aria-label="Exámenes" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {grupos.map((g) => (
              <Link
                key={g.clave}
                href={`/pacientes/${p.id}/resultados?examen=${encodeURIComponent(g.clave)}`}
                aria-current={g.clave === elegido.clave ? "page" : undefined}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${
                  g.clave === elegido.clave
                    ? "border-marca-500 bg-marca-50 text-marca-700"
                    : "border-slate-200 bg-superficie text-slate-600"
                }`}
              >
                {g.examen}
              </Link>
            ))}
          </nav>

          <div className="space-y-3 sm:space-y-4 @3xl:grid @3xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] @3xl:items-start @3xl:gap-5 @3xl:space-y-0">
          <Tarjeta
            titulo={
              <>
                {elegido.examen}
                {elegido.unidad && <span className="font-normal text-slate-500"> · {elegido.unidad}</span>}
              </>
            }
          >
            <GraficoEvolucion
              puntos={elegido.puntos.map((x) => ({ fecha: x.fecha, valor: Number(x.valor) }))}
              unidad={elegido.unidad}
              examen={elegido.examen}
            />
            <p className="mt-1 text-xs text-slate-500">Toca o pasa el cursor sobre el gráfico para ver cada valor.</p>
          </Tarjeta>

          <Tarjeta titulo="Valores">
            <ul className="-mx-1 divide-y divide-slate-100">
              {[...elegido.puntos].reverse().map((x) => (
                <li key={x.id} className="flex items-center gap-3 px-1 py-2">
                  <span className="flex-1 text-sm text-slate-600">{formatearFecha(x.fecha)}</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {formatearValor(Number(x.valor))}
                    {x.unidad && <span className="ml-1 text-sm font-normal text-slate-500">{x.unidad}</span>}
                  </span>
                  <BotonConfirmar
                    accion={eliminarResultado.bind(null, x.id)}
                    pregunta={`¿Eliminar el resultado de ${x.examen} del ${formatearFecha(x.fecha)}?`}
                  >
                    Eliminar
                  </BotonConfirmar>
                </li>
              ))}
            </ul>
          </Tarjeta>
          </div>
        </>
      )}
    </>
  );
}

export default function PaginaResultados({ params, searchParams }: PageProps<"/pacientes/[id]/resultados">) {
  return (
    <TransicionPagina>
      <div className="escalonado space-y-3 sm:space-y-4">
        <Suspense fallback={<Cargando />}>
          <Contenido params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
