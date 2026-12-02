import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ATRAS, TransicionPagina } from "@/components/transicion";
import { Cargando, Tarjeta } from "@/components/ui";
import { hoyEnChile } from "@/lib/fechas";
import { normalizar } from "@/lib/medicamentos";
import { formatearRut } from "@/lib/rut";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { FormularioCertificado } from "./formulario-certificado";

export const metadata: Metadata = { title: "Certificado médico" };

async function Contenido({ params }: { params: PageProps<"/pacientes/[id]/certificado">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const sesion = await obtenerSesionMedico();
  const supabase = await createClient();
  const [{ data: p }, { data: ficha }, { data: consulta }] = await Promise.all([
    supabase.from("pacientes").select("id, nombres, apellidos, rut").eq("id", id).maybeSingle(),
    supabase.from("fichas_clinicas").select("diagnosticos").eq("paciente_id", id).maybeSingle(),
    supabase.from("consultas").select("firma_actualizada_at").eq("id", sesion.consulta.id).single(),
  ]);
  if (!p) notFound();
  const hoy = hoyEnChile();

  return (
    <>
      <Link transitionTypes={ATRAS} href={`/pacientes/${p.id}`} className="text-sm font-medium text-marca-700">
        ‹ Ficha del paciente
      </Link>
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Certificado médico</h1>
        <p className="text-slate-500">
          {p.nombres} {p.apellidos} · {formatearRut(p.rut)}
        </p>
      </div>
      <Tarjeta>
        <FormularioCertificado
          pacienteId={p.id}
          paciente={{ nombre: `${p.nombres} ${p.apellidos}`, rut: formatearRut(p.rut) }}
          archivo={`certificado-${normalizar(p.apellidos).replace(/[^a-z0-9]+/g, "-")}-${hoy}.pdf`}
          hoy={hoy}
          hayFirma={Boolean(consulta?.firma_actualizada_at)}
          diagnosticoFicha={(ficha?.diagnosticos ?? "").split("\n")[0].slice(0, 300)}
        />
      </Tarjeta>
      <p className="px-1 text-sm text-slate-500">
        El certificado no se guarda: se arma con lo que escribas, con el mismo formato de tus recetas.
      </p>
    </>
  );
}

export default function PaginaCertificado({ params }: PageProps<"/pacientes/[id]/certificado">) {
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
