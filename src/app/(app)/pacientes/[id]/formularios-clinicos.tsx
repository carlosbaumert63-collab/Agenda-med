"use client";

import { useActionState, useRef, useEffect } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, clasesBotonPeligro } from "@/components/ui";
import { estadoInicial, type EstadoFormulario } from "@/lib/formularios";

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;

const clasesCampo =
  "block w-full rounded-xl border border-slate-300 bg-superficie px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100 aria-[invalid=true]:border-red-400";

/** Nueva atención: motivo y anamnesis, examen físico (con plantilla), diagnóstico e indicaciones. */
export function FormularioEvolucion({
  accion,
  hoy,
  plantilla,
  diagnosticos,
  pacienteId,
  conFirma,
}: {
  accion: Accion;
  hoy: string;
  plantilla: string;
  diagnosticos: string[];
  pacienteId: string;
  conFirma: boolean;
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const formulario = useRef<HTMLFormElement>(null);
  const v = estado.ok ? undefined : estado.valores;
  const e = estado.errores ?? {};

  useEffect(() => {
    if (estado.ok) formulario.current?.reset();
  }, [estado]);

  return (
    <form ref={formulario} action={enviar} className="space-y-4" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado.ok && (
        <Aviso tipo="ok">
          <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            {estado.ok}
            {estado.id && (
              <a
                href={`/pacientes/${pacienteId}/evolucion/${estado.id}/pdf${conFirma ? "?firma=1" : ""}`}
                target="_blank"
                rel="noopener"
                className="font-semibold underline underline-offset-2"
              >
                Ver informe PDF
              </a>
            )}
          </span>
        </Aviso>
      )}

      <div className="flex items-center justify-between gap-3">
        <label htmlFor="ev-fecha" className="text-sm font-medium text-slate-700">
          Fecha de la atención
        </label>
        <input
          id="ev-fecha"
          name="fecha"
          type="date"
          required
          defaultValue={v?.fecha ?? hoy}
          aria-invalid={e.fecha ? true : undefined}
          className="rounded-xl border border-slate-300 bg-superficie px-3 py-2 text-slate-900 shadow-sm outline-none transition focus:border-marca-500 focus:ring-4 focus:ring-marca-100 aria-[invalid=true]:border-red-400"
        />
      </div>
      {e.fecha && <p className="text-sm text-red-600">{e.fecha}</p>}

      <div className="space-y-1.5">
        <label htmlFor="ev-motivo" className="block text-sm font-medium text-slate-700">
          Motivo de consulta y anamnesis
        </label>
        <textarea
          id="ev-motivo"
          name="motivo"
          rows={4}
          placeholder="Motivo de consulta actual, evolución desde el último control, síntomas, adherencia al tratamiento…"
          defaultValue={v?.motivo ?? ""}
          aria-invalid={e.motivo ? true : undefined}
          className={`${clasesCampo} leading-relaxed`}
        />
        {e.motivo && <p className="text-sm text-red-600">{e.motivo}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ev-examen" className="block text-sm font-medium text-slate-700">
          Examen físico
        </label>
        <textarea
          id="ev-examen"
          name="examen_fisico"
          rows={plantilla ? Math.min(12, plantilla.split("\n").length + 2) : 5}
          placeholder="Hallazgos del examen físico"
          defaultValue={v?.examen_fisico ?? plantilla}
          aria-invalid={e.examen_fisico ? true : undefined}
          className={`${clasesCampo} leading-relaxed`}
        />
        <p className="text-xs text-slate-500">
          {plantilla
            ? "Viene con tu plantilla: completa lo que corresponda. Si no la tocas, no se guarda."
            : "Puedes crear una plantilla para el examen físico en «Consulta»."}
        </p>
        {e.examen_fisico && <p className="text-sm text-red-600">{e.examen_fisico}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ev-diagnostico" className="block text-sm font-medium text-slate-700">
          Diagnóstico
        </label>
        <input
          id="ev-diagnostico"
          name="diagnostico"
          list="ev-diagnosticos"
          autoComplete="off"
          placeholder="Escribe o elige un diagnóstico"
          defaultValue={v?.diagnostico ?? ""}
          aria-invalid={e.diagnostico ? true : undefined}
          className={clasesCampo}
        />
        <datalist id="ev-diagnosticos">
          {diagnosticos.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>
        {e.diagnostico && <p className="text-sm text-red-600">{e.diagnostico}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ev-indicaciones" className="block text-sm font-medium text-slate-700">
          Indicaciones
        </label>
        <textarea
          id="ev-indicaciones"
          name="indicaciones"
          rows={4}
          placeholder="Tratamiento, exámenes, próximo control…"
          defaultValue={v?.indicaciones ?? ""}
          aria-invalid={e.indicaciones ? true : undefined}
          className={clasesCampo}
        />
        {e.indicaciones && <p className="text-sm text-red-600">{e.indicaciones}</p>}
      </div>

      <div className="flex justify-end">
        <BotonEnviar enviando="Guardando…">Guardar evolución</BotonEnviar>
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
