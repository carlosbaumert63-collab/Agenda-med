import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { BotonEnviar } from "@/components/boton-enviar";
import { ADELANTE, ATRAS, TransicionPagina } from "@/components/transicion";
import { Aviso, Cargando, Tarjeta, clasesBotonSecundario } from "@/components/ui";
import { formatearDiaMes, formatearFecha, formatearFechaHora } from "@/lib/fechas";
import { leerItems, normalizar, plantillasQueAplican } from "@/lib/medicamentos";
import { formatearRut } from "@/lib/rut";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { agregarExamenesAlControl, anularReceta } from "../actions";
import { AccionesPdf } from "@/components/acciones-pdf";

export const metadata: Metadata = { title: "Receta" };

async function Detalle({
  params,
  searchParams,
}: {
  params: PageProps<"/recetas/[id]">["params"];
  searchParams: PageProps<"/recetas/[id]">["searchParams"];
}) {
  const [{ id }, { nueva }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  await obtenerSesionMedico();
  const supabase = await createClient();
  const { data: r } = await supabase
    .from("recetas")
    .select(
      "id, fecha, diagnostico, indicaciones, medicamentos, cronica, vigencia_meses, vence_el, con_firma, anulada_at, paciente:pacientes(id, nombres, apellidos, rut)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!r || !r.paciente) notFound();

  const [{ data: plantillas }, { data: control }] = await Promise.all([
    supabase.from("plantillas_examenes").select("medicamento, examenes, cada_meses"),
    supabase
      .from("controles")
      .select("fecha_objetivo, examenes")
      .eq("paciente_id", r.paciente.id)
      .in("estado", ["pendiente", "agendado"])
      .maybeSingle(),
  ]);

  const items = leerItems(r.medicamentos);
  const sugeridas = plantillasQueAplican(items, plantillas ?? []);
  const enControl = new Set((control?.examenes ?? "").split(",").map((x) => normalizar(x)));
  const faltan = sugeridas.some((p) => p.examenes.split(",").some((x) => !enControl.has(normalizar(x))));
  const nombre = `${r.paciente.nombres} ${r.paciente.apellidos}`;
  const archivo = `receta-${normalizar(r.paciente.apellidos).replace(/[^a-z0-9]+/g, "-")}-${r.fecha}.pdf`;

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Receta</h1>
          <Link
            transitionTypes={ATRAS}
            href={`/pacientes/${r.paciente.id}`}
            className="text-slate-600 underline-offset-2 hover:underline"
          >
            {nombre} · {formatearRut(r.paciente.rut)}
          </Link>
        </div>
        {r.anulada_at ? (
          <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">Anulada</span>
        ) : r.cronica ? (
          <span className="shrink-0 rounded-full bg-marca-50 px-2.5 py-1 text-xs font-semibold text-marca-700">Crónica</span>
        ) : null}
      </div>

      {nueva === "1" && !r.anulada_at && <Aviso tipo="ok">Receta guardada. Ya puedes ver, imprimir o compartir el PDF.</Aviso>}

      {!r.anulada_at && (
        <AccionesPdf url={`/recetas/${r.id}/pdf`} nombreArchivo={archivo} />
      )}

      <Tarjeta titulo={`Emitida el ${formatearFecha(r.fecha)}`}>
        {r.diagnostico && <p className="mb-3 text-sm text-slate-700">Diagnóstico: {r.diagnostico}</p>}
        <ol className="space-y-3">
          {items.map((item, i) => (
            <li key={i} className="rounded-xl bg-slate-50 p-3">
              <p className="font-semibold text-slate-900">
                {i + 1}. {item.medicamento}
              </p>
              <p className="text-sm text-slate-700">{item.indicacion}</p>
              {item.cantidad && <p className="text-sm text-slate-500">Cantidad: {item.cantidad}</p>}
            </li>
          ))}
        </ol>
        {r.indicaciones && <p className="mt-3 text-sm text-slate-700">Indicaciones: {r.indicaciones}</p>}
        <p className="mt-3 text-sm text-slate-500">
          {r.cronica && r.vence_el ? `Uso crónico · vigente hasta el ${formatearFecha(r.vence_el)}` : "Receta de uso no crónico"}
          {r.con_firma ? " · con firma" : " · para firmar a mano"}
        </p>
        {r.anulada_at && (
          <p className="mt-2 text-sm font-medium text-red-700">Anulada el {formatearFechaHora(r.anulada_at)}</p>
        )}
      </Tarjeta>

      {sugeridas.length > 0 && !r.anulada_at && (
        <Tarjeta titulo="Exámenes sugeridos por el tratamiento">
          <ul className="space-y-2 text-sm text-slate-700">
            {sugeridas.map((p) => (
              <li key={p.medicamento}>
                <span className="font-semibold text-slate-900">{p.medicamento}:</span> {p.examenes}{" "}
                <span className="text-slate-500">(cada {p.cada_meses === 1 ? "mes" : `${p.cada_meses} meses`})</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t border-slate-100 pt-3">
            {faltan ? (
              <form action={agregarExamenesAlControl.bind(null, r.id)} className="space-y-2">
                <p className="text-sm text-slate-600">
                  {control
                    ? `Se sumarán al próximo control (aprox. ${formatearDiaMes(control.fecha_objetivo)}) y al correo de recordatorio.`
                    : "El paciente no tiene próximo control: se creará uno con el plazo más corto y estos exámenes."}
                </p>
                <BotonEnviar enviando="Agregando…" className={`${clasesBotonSecundario} w-full`}>
                  Agregar al próximo control
                </BotonEnviar>
              </form>
            ) : (
              <p className="text-sm font-medium text-emerald-700">
                Ya están en el próximo control (aprox. {control ? formatearDiaMes(control.fecha_objetivo) : ""}).
              </p>
            )}
            <Link href="/consulta/plantillas" className="mt-2 inline-block text-sm text-marca-700 underline-offset-2 hover:underline">
              Editar plantillas de exámenes
            </Link>
          </div>
        </Tarjeta>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          transitionTypes={ADELANTE}
          href={`/pacientes/${r.paciente.id}/recetas/nueva?desde=${r.id}`}
          className={clasesBotonSecundario}
        >
          Renovar (nueva receta igual)
        </Link>
        {!r.anulada_at && (
          <BotonConfirmar
            accion={anularReceta.bind(null, r.id)}
            pregunta="¿Anular esta receta? El PDF quedará marcado como ANULADA."
          >
            Anular receta
          </BotonConfirmar>
        )}
      </div>
    </>
  );
}

export default function PaginaReceta({ params, searchParams }: PageProps<"/recetas/[id]">) {
  return (
    <TransicionPagina>
      <div className="escalonado mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
        <Suspense fallback={<Cargando />}>
          <Detalle params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
