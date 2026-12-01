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

const clasesCampo =
  "block w-full rounded-xl border border-slate-300 bg-superficie px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100 aria-[invalid=true]:border-red-400";

/** Nueva atención: motivo, examen físico (con plantilla), diagnóstico e indicaciones. */
export function FormularioEvolucion({
  accion,
  hoy,
  plantilla,
  diagnosticos,
}: {
  accion: Accion;
  hoy: string;
  plantilla: string;
  diagnosticos: string[];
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
      {estado.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]">
        <div className="space-y-1.5">
          <label htmlFor="ev-motivo" className="block text-sm font-medium text-slate-700">
            Motivo de consulta
          </label>
          <input
            id="ev-motivo"
            name="motivo"
            autoComplete="off"
            list="ev-motivos"
            placeholder="Ej: Control, dolor en manos"
            defaultValue={v?.motivo ?? ""}
            aria-invalid={e.motivo ? true : undefined}
            className={clasesCampo}
          />
          <datalist id="ev-motivos">
            {["Control", "Primera consulta", "Revisión de exámenes", "Infiltración", "Reagudización"].map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          {e.motivo && <p className="text-sm text-red-600">{e.motivo}</p>}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ev-fecha" className="block text-sm font-medium text-slate-700">
            Fecha
          </label>
          <input
            id="ev-fecha"
            name="fecha"
            type="date"
            required
            defaultValue={v?.fecha ?? hoy}
            aria-invalid={e.fecha ? true : undefined}
            className={clasesCampo}
          />
          {e.fecha && <p className="text-sm text-red-600">{e.fecha}</p>}
        </div>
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
          Indicaciones y plan
        </label>
        <textarea
          id="ev-indicaciones"
          name="indicaciones"
          rows={3}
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
