import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { Cargando } from "@/components/ui";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { editarPaciente } from "../../actions";
import { FormularioPaciente } from "../../formulario-paciente";
import { ATRAS, TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Editar paciente" };

async function Edicion({ params }: { params: PageProps<"/pacientes/[id]/editar">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  await obtenerSesion();
  const supabase = await createClient();
  const { data: paciente } = await supabase
    .from("pacientes")
    .select(
      "id, rut, nombres, apellidos, fecha_nacimiento, sexo, email, telefono, direccion, comuna, prevision, acepta_recordatorios",
    )
    .eq("id", id)
    .maybeSingle();
  if (!paciente) notFound();

  return (
    <div className="escalonado space-y-3 sm:space-y-4">
      <div>
        <Link transitionTypes={ATRAS} href={`/pacientes/${id}`} className="text-sm font-medium text-marca-700">
          ‹ {paciente.nombres} {paciente.apellidos}
        </Link>
        <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Editar paciente</h1>
      </div>
      <FormularioPaciente
        accion={editarPaciente.bind(null, id)}
        paciente={paciente}
        volverA={`/pacientes/${id}`}
        textoBoton="Guardar cambios"
      />
    </div>
  );
}

export default function EditarPaciente({ params }: PageProps<"/pacientes/[id]/editar">) {
  return (
    <TransicionPagina>
        <div className="mx-auto w-full max-w-3xl">
          <Suspense fallback={<Cargando />}>
        <Edicion params={params} />
      </Suspense>
        </div>
    </TransicionPagina>
  );
}
