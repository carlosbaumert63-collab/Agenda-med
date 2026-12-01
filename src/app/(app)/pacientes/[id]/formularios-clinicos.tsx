"use client";

import { useActionState, useRef, useEffect } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoArea, clasesBotonPeligro } from "@/components/ui";
import { estadoInicial, type EstadoFormulario } from "@/lib/formularios";

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;

export function FormularioFicha({
  accion,
  ficha,
}: {
  accion: Accion;
  ficha: { diagnosticos: string | null; antecedentes: string | null; alergias: string | null } | null;
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const v = estado.valores;
  const e = estado.errores ?? {};
  return (
    <form action={enviar} className="space-y-4">
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <CampoArea
        label="Diagnósticos"
        name="diagnosticos"
        placeholder="Ej: Artritis reumatoide seropositiva (2019)"
        defaultValue={v?.diagnosticos ?? ficha?.diagnosticos ?? ""}
        error={e.diagnosticos}
      />
      <CampoArea
        label="Antecedentes"
        name="antecedentes"
        placeholder="Mórbidos, quirúrgicos, familiares, hábitos…"
        defaultValue={v?.antecedentes ?? ficha?.antecedentes ?? ""}
        error={e.antecedentes}
      />
      <CampoArea
        label="Alergias"
        name="alergias"
        rows={2}
        placeholder="Ej: Sulfas"
        defaultValue={v?.alergias ?? ficha?.alergias ?? ""}
        error={e.alergias}
      />
      <div className="flex items-center justify-end gap-3">
        {estado.ok && (
          <span role="status" className="text-sm font-medium text-emerald-700">
            {estado.ok}
          </span>
        )}
        <BotonEnviar>Guardar ficha</BotonEnviar>
      </div>
    </form>
  );
}

export function FormularioNota({ accion }: { accion: Accion }) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const formulario = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (estado.ok) formulario.current?.reset();
  }, [estado]);

  return (
    <form ref={formulario} action={enviar} className="space-y-3">
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <CampoArea
        label="Nueva nota de consulta"
        name="contenido"
        rows={4}
        placeholder="Evolución, examen físico, indicaciones…"
        defaultValue={estado.ok ? "" : (estado.valores?.contenido ?? "")}
        error={estado.errores?.contenido}
      />
      <div className="flex justify-end">
        <BotonEnviar>Agregar nota</BotonEnviar>
      </div>
    </form>
  );
}

export function BotonEliminarPaciente({ accion, nombre }: { accion: () => Promise<void>; nombre: string }) {
  return (
    <form
      action={accion}
      onSubmit={(ev) => {
        if (
          !confirm(
            `¿Eliminar a ${nombre}?\n\nSe borrarán sus datos, su ficha clínica y sus notas. Esta acción no se puede deshacer.`,
          )
        ) {
          ev.preventDefault();
        }
      }}
    >
      <BotonEnviar enviando="Eliminando…" className={clasesBotonPeligro}>
        Eliminar paciente
      </BotonEnviar>
    </form>
  );
}
