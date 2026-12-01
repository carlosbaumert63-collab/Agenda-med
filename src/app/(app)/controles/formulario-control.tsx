"use client";

import { useActionState, useRef } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoArea, CampoTexto } from "@/components/ui";
import { PLAZOS_CONTROL } from "@/lib/agenda";
import { sumarMeses } from "@/lib/fechas";
import { estadoInicial, type EstadoFormulario } from "@/lib/formularios";

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;

export function FormularioControl({
  accion,
  hoy,
  inicial,
  fechaFijadaPorCita,
  textoBoton,
}: {
  accion: Accion;
  /** Fecha de hoy en Chile (desde el servidor, para no depender del reloj del teléfono). */
  hoy: string;
  inicial?: { fecha_objetivo: string; examenes: string; dias_aviso: number };
  /** Si el control ya tiene hora agendada, la fecha la define la cita. */
  fechaFijadaPorCita?: boolean;
  textoBoton: string;
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const fecha = useRef<HTMLInputElement>(null);
  const v = estado.valores;
  const e = estado.errores ?? {};

  return (
    <form action={enviar} className="space-y-4" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}

      {fechaFijadaPorCita ? (
        <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-600">
          La fecha la define la cita agendada. Para cambiarla, reagenda la cita.
        </p>
      ) : (
        <div className="space-y-2">
          <CampoTexto
            ref={fecha}
            label="Fecha aproximada del control"
            name="fecha_objetivo"
            type="date"
            min={hoy}
            required
            defaultValue={v?.fecha_objetivo ?? inicial?.fecha_objetivo ?? ""}
            error={e.fecha_objetivo}
          />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Atajos de fecha">
            {PLAZOS_CONTROL.map((p) => (
              <button
                key={p.meses}
                type="button"
                onClick={() => {
                  if (fecha.current) fecha.current.value = sumarMeses(hoy, p.meses);
                }}
                className="rounded-full border border-marca-200 bg-marca-50 px-3 py-1.5 text-sm font-semibold text-marca-700 hover:bg-marca-100 active:bg-marca-200"
              >
                En {p.texto}
              </button>
            ))}
          </div>
        </div>
      )}

      <CampoArea
        label="Exámenes que debe traer"
        name="examenes"
        rows={2}
        placeholder="Ej: hemograma, perfil hepático, creatinina, VHS, PCR"
        defaultValue={v?.examenes ?? inicial?.examenes ?? ""}
        error={e.examenes}
        ayuda="Se incluirán en el recordatorio para que el paciente llegue con los resultados."
      />
      <CampoTexto
        label="Recordar por correo con cuántos días de anticipación"
        name="dias_aviso"
        type="number"
        inputMode="numeric"
        min={1}
        max={60}
        required
        defaultValue={v?.dias_aviso ?? String(inicial?.dias_aviso ?? 7)}
        error={e.dias_aviso}
      />

      <div className="flex items-center justify-end gap-3">
        {estado.ok && (
          <span role="status" className="text-sm font-medium text-emerald-700">
            {estado.ok}
          </span>
        )}
        <BotonEnviar>{textoBoton}</BotonEnviar>
      </div>
    </form>
  );
}
