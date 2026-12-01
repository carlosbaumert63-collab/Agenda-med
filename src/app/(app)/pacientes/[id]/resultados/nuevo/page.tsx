import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ATRAS, TransicionPagina } from "@/components/transicion";
import { Cargando, Tarjeta } from "@/components/ui";
import { EXAMENES_CON_VALOR, agruparResultados } from "@/lib/examenes";
import { hoyEnChile } from "@/lib/fechas";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { registrarResultados } from "../actions";
import { FormularioResultados } from "./formulario-resultados";

export const metadata: Metadata = { title: "Registrar resultados" };

// Si el paciente aún no tiene resultados, se sugieren los de control habitual.
const POR_DEFECTO = ["Hemoglobina", "Leucocitos", "Plaquetas", "VHS", "PCR", "GOT (AST)", "GPT (ALT)", "Creatinina"];

async function Contenido({ params }: { params: PageProps<"/pacientes/[id]/resultados/nuevo">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  await obtenerSesionMedico();
  const supabase = await createClient();
  const [{ data: p }, { data: filas }] = await Promise.all([
    supabase.from("pacientes").select("id, nombres, apellidos").eq("id", id).maybeSingle(),
    supabase.from("resultados_examenes").select("id, fecha, examen, valor, unidad").eq("paciente_id", id),
  ]);
  if (!p) notFound();

  const grupos = agruparResultados(filas ?? []);
  const sugeridos = grupos.length
    ? grupos.map((g) => ({ examen: g.examen, unidad: g.unidad ?? "" }))
    : POR_DEFECTO.map((nombre) => ({
        examen: nombre,
        unidad: EXAMENES_CON_VALOR.find((x) => x.nombre === nombre)?.unidad ?? "",
      }));

  return (
    <>
      <Link transitionTypes={ATRAS} href={`/pacientes/${p.id}/resultados`} className="text-sm font-medium text-marca-700">
        ‹ Resultados
      </Link>
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Registrar resultados</h1>
        <p className="text-slate-500">
          {p.nombres} {p.apellidos}
        </p>
      </div>
      <Tarjeta>
        <FormularioResultados
          accion={registrarResultados.bind(null, p.id)}
          hoy={hoyEnChile()}
          sugeridos={sugeridos}
          volverA={`/pacientes/${p.id}/resultados`}
        />
      </Tarjeta>
    </>
  );
}

export default function PaginaNuevosResultados({ params }: PageProps<"/pacientes/[id]/resultados/nuevo">) {
  return (
    <TransicionPagina>
      <div className="escalonado mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
        <Suspense fallback={<Cargando />}>
          <Contenido params={params} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
