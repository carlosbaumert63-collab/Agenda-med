"use client";

import { useActionState, useEffect, useRef } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso } from "@/components/ui";
import { estadoInicial, type EstadoFormulario } from "@/lib/formularios";

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;

const clasesInput =
  "block w-full rounded-lg border border-slate-300 bg-superficie px-3 py-2 text-slate-900 outline-none transition focus:border-marca-500 focus:ring-4 focus:ring-marca-100 aria-[invalid=true]:border-red-400";

export function FormularioPlantilla({
  accion,
  inicial,
  nueva,
}: {
  accion: Accion;
  inicial?: { medicamento: string; examenes: string; cada_meses: number };
  nueva?: boolean;
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const formulario = useRef<HTMLFormElement>(null);
  const v = estado.valores;
  const e = estado.errores ?? {};

  useEffect(() => {
    if (nueva && estado.ok) formulario.current?.reset();
  }, [estado, nueva]);

  return (
    <form ref={formulario} action={enviar} className="space-y-2" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <div className="grid grid-cols-[1fr_6rem] gap-2">
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Medicamento</span>
          <input
            name="medicamento"
            defaultValue={v?.medicamento ?? inicial?.medicamento ?? ""}
            placeholder="Ej: Metotrexato"
            aria-invalid={e.medicamento ? true : undefined}
            className={`${clasesInput} font-semibold`}
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Cada (meses)</span>
          <input
            name="cada_meses"
            type="number"
            inputMode="numeric"
            min={1}
            max={24}
            defaultValue={v?.cada_meses ?? String(inicial?.cada_meses ?? 3)}
            aria-invalid={e.cada_meses ? true : undefined}
            className={clasesInput}
          />
        </label>
      </div>
      <label className="block">
        <span className="text-xs font-medium text-slate-500">Exámenes de control</span>
        <textarea
          name="examenes"
          rows={2}
          defaultValue={v?.examenes ?? inicial?.examenes ?? ""}
          placeholder="Ej: Hemograma, perfil hepático, creatinina"
          aria-invalid={e.examenes ? true : undefined}
          className={clasesInput}
        />
      </label>
      {(e.medicamento || e.examenes || e.cada_meses) && (
        <p className="text-sm text-red-600">{e.medicamento ?? e.examenes ?? e.cada_meses}</p>
      )}
      <div className="flex items-center justify-end gap-3">
        {estado.ok && (
          <span role="status" className="text-sm font-medium text-emerald-700">
            {estado.ok}
          </span>
        )}
        <BotonEnviar
          enviando="Guardando…"
          className="rounded-lg bg-marca-50 px-3 py-2 text-sm font-semibold text-marca-700 hover:bg-marca-100 disabled:opacity-60"
        >
          {nueva ? "Agregar" : "Guardar"}
        </BotonEnviar>
      </div>
    </form>
  );
}
