import type { Metadata } from "next";
import Link from "next/link";
import { crearPaciente } from "../actions";
import { FormularioPaciente } from "../formulario-paciente";
import { ATRAS, TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Nuevo paciente" };

export default function NuevoPaciente() {
  return (
    <TransicionPagina>
      <div className="escalonado space-y-4">
        <div>
          <Link transitionTypes={ATRAS} href="/pacientes" className="text-sm font-medium text-marca-700">
            ‹ Pacientes
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Nuevo paciente</h1>
        </div>
        <FormularioPaciente accion={crearPaciente} volverA="/pacientes" textoBoton="Guardar paciente" />
      </div>
    </TransicionPagina>
  );
}
