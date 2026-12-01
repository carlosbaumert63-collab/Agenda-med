import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ADELANTE, ATRAS, TransicionPagina } from "@/components/transicion";
import { Aviso, Cargando, Tarjeta } from "@/components/ui";
import { formatearFechaHora } from "@/lib/fechas";
import { obtenerSesionPaciente } from "@/lib/sesion-paciente";
import { createClient } from "@/lib/supabase/server";
import { pedirHora } from "../../actions";
import { DatosMedico } from "../../datos-medico";
import { FormularioPedirHora } from "./formulario-pedir-hora";

export const metadata: Metadata = { title: "Pedir hora" };

async function Perfil({ params }: { params: PageProps<"/portal/medicos/[id]">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const sesion = await obtenerSesionPaciente();
  const supabase = await createClient();
  const [{ data: medicos }, { data: pendiente }] = await Promise.all([
    supabase.rpc("buscar_medicos", { p_consulta: id }),
    supabase
      .from("solicitudes")
      .select("id, created_at")
      .eq("consulta_id", id)
      .eq("estado", "pendiente")
      .maybeSingle(),
  ]);
  const medico = medicos?.[0];
  if (!medico) notFound();

  return (
    <>
      <Tarjeta>
        <DatosMedico m={medico} />
      </Tarjeta>

      {pendiente ? (
        <Aviso tipo="info">
          <p className="font-semibold">Ya le pediste hora a este médico</p>
          <p className="mt-1">Te avisaremos por correo cuando la consulta te asigne la hora.</p>
          <p className="mt-1 text-xs opacity-80">Enviada el {formatearFechaHora(pendiente.created_at)}</p>
          <Link
            transitionTypes={ADELANTE}
            href="/portal/horas"
            className="mt-2 inline-block font-semibold text-marca-700 underline-offset-2 hover:underline"
          >
            Ver mis horas
          </Link>
        </Aviso>
      ) : (
        <Tarjeta titulo="Pedir hora">
          <FormularioPedirHora
            accion={pedirHora.bind(null, medico.consulta_id)}
            consulta={medico.consulta_nombre}
            email={sesion.email}
          />
        </Tarjeta>
      )}
    </>
  );
}

export default function PaginaMedico({ params }: PageProps<"/portal/medicos/[id]">) {
  return (
    <TransicionPagina>
      <div className="escalonado mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
        <Link
          transitionTypes={ATRAS}
          href="/portal"
          className="inline-block text-sm font-medium text-marca-700 underline-offset-2 hover:underline"
        >
          ‹ Buscar médico
        </Link>
        <Suspense fallback={<Cargando />}>
          <Perfil params={params} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
