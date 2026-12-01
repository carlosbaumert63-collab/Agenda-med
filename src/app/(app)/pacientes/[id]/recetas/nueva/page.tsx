import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ATRAS, TransicionPagina } from "@/components/transicion";
import { Aviso, Cargando, Tarjeta } from "@/components/ui";
import { calcularEdad, hoyEnChile } from "@/lib/fechas";
import { leerItems } from "@/lib/medicamentos";
import { formatearRut } from "@/lib/rut";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { crearReceta } from "../../../../recetas/actions";
import { FormularioReceta } from "../../../../recetas/formulario-receta";

export const metadata: Metadata = { title: "Nueva receta" };

async function Contenido({
  params,
  searchParams,
}: {
  params: PageProps<"/pacientes/[id]/recetas/nueva">["params"];
  searchParams: PageProps<"/pacientes/[id]/recetas/nueva">["searchParams"];
}) {
  const [{ id }, { desde }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const sesion = await obtenerSesionMedico();
  const supabase = await createClient();
  const desdeId = typeof desde === "string" && z.uuid().safeParse(desde).success ? desde : null;

  const [{ data: p }, { data: consulta }, { data: anterior }] = await Promise.all([
    supabase.from("pacientes").select("id, nombres, apellidos, rut, fecha_nacimiento").eq("id", id).maybeSingle(),
    supabase
      .from("consultas")
      .select("medico_rut, medico_registro, firma_actualizada_at")
      .eq("id", sesion.consulta.id)
      .single(),
    desdeId
      ? supabase
          .from("recetas")
          .select("medicamentos, diagnostico, indicaciones, cronica, vigencia_meses")
          .eq("id", desdeId)
          .eq("paciente_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!p) notFound();

  const faltanDatos = !consulta?.medico_rut || !consulta?.medico_registro;

  return (
    <>
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {anterior ? "Renovar receta" : "Nueva receta"}
        </h1>
        <p className="text-slate-500">
          {p.nombres} {p.apellidos} · {formatearRut(p.rut)}
          {p.fecha_nacimiento && ` · ${calcularEdad(p.fecha_nacimiento)} años`}
        </p>
      </div>

      {faltanDatos && (
        <Aviso tipo="info">
          Para que la receta salga completa, agrega tu RUT y tu número de registro de la Superintendencia de Salud en{" "}
          <Link href="/consulta#datos-receta" className="font-semibold underline underline-offset-2">
            Consulta → Datos para recetas
          </Link>
          .
        </Aviso>
      )}

      <Tarjeta>
        <FormularioReceta
          accion={crearReceta.bind(null, p.id)}
          hoy={hoyEnChile()}
          hayFirma={Boolean(consulta?.firma_actualizada_at)}
          volverA={`/pacientes/${p.id}`}
          inicial={{
            items: anterior ? leerItems(anterior.medicamentos) : [],
            diagnostico: anterior?.diagnostico ?? "",
            indicaciones: anterior?.indicaciones ?? "",
            cronica: anterior?.cronica ?? false,
            vigencia_meses: anterior?.vigencia_meses ?? 3,
          }}
        />
      </Tarjeta>
    </>
  );
}

export default function PaginaNuevaReceta({ params, searchParams }: PageProps<"/pacientes/[id]/recetas/nueva">) {
  return (
    <TransicionPagina>
      <div className="escalonado mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
        <Suspense fallback={<Cargando />}>
          <VolverAFicha params={params} />
        </Suspense>
        <Suspense fallback={<Cargando />}>
          <Contenido params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}

async function VolverAFicha({ params }: { params: PageProps<"/pacientes/[id]/recetas/nueva">["params"] }) {
  const { id } = await params;
  return (
    <Link transitionTypes={ATRAS} href={`/pacientes/${id}`} className="text-sm font-medium text-marca-700">
      ‹ Ficha del paciente
    </Link>
  );
}
