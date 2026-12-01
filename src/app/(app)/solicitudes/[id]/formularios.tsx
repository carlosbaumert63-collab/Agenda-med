"use client";

import { useActionState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoArea, CampoSelect, CampoTexto, clasesBotonPeligro } from "@/components/ui";
import { DURACIONES } from "@/lib/agenda";
import { estadoInicial, type EstadoFormulario } from "@/lib/formularios";

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;

export function FormularioAceptar({
  accion,
  fecha,
  hora,
  hoy,
}: {
  accion: Accion;
  fecha: string;
  hora: string;
  hoy: string;
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const v = estado.valores;
  const e = estado.errores ?? {};

  return (
    <form action={enviar} className="space-y-4" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado.advertencia && (
        <div role="alert" className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p>{estado.advertencia}</p>
          <label className="flex items-center gap-2.5 font-semibold">
            <input type="checkbox" name="forzar" className="size-5 accent-amber-600" />
            Agendar igual (superponer las citas)
          </label>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <CampoTexto
          label="Fecha"
          name="fecha"
          type="date"
          min={hoy}
          required
          defaultValue={v?.fecha ?? fecha}
          error={e.fecha}
        />
        <CampoTexto
          label="Hora"
          name="hora"
          type="time"
          step={300}
          required
          defaultValue={v?.hora ?? hora}
          error={e.hora}
        />
      </div>
      <CampoSelect
        label="Duración"
        name="duracion_min"
        defaultValue={v?.duracion_min ?? "30"}
        error={e.duracion_min}
        opciones={DURACIONES.map((d) => ({ valor: String(d), texto: `${d} minutos` }))}
      />
      <CampoArea
        label="Mensaje para el paciente (opcional)"
        name="respuesta"
        rows={2}
        placeholder="Ej: Traiga sus exámenes anteriores"
        defaultValue={v?.respuesta}
        error={e.respuesta}
      />
      <BotonEnviar enviando="Agendando…" className="w-full rounded-xl bg-marca-600 px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.97] disabled:opacity-60">
        Agendar y avisar al paciente
      </BotonEnviar>
      <p className="text-center text-sm text-slate-500">
        Se crea la cita en tu agenda y, si no existe, la ficha del paciente con sus datos.
      </p>
    </form>
  );
}

export function FormularioRechazar({ accion }: { accion: Accion }) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  return (
    <form action={enviar} className="space-y-3" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <CampoArea
        label="Mensaje para el paciente (opcional)"
        name="respuesta"
        rows={2}
        placeholder="Ej: No tengo horas disponibles hasta enero"
        defaultValue={estado.valores?.respuesta}
        error={estado.errores?.respuesta}
      />
      <BotonEnviar enviando="Rechazando…" className={`${clasesBotonPeligro} w-full`}>
        Rechazar solicitud
      </BotonEnviar>
    </form>
  );
}
