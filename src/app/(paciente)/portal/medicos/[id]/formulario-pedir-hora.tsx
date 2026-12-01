"use client";

import { useActionState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoArea, CampoTexto } from "@/components/ui";
import { estadoInicial, type EstadoFormulario } from "@/lib/formularios";
import { DIAS_SEMANA, FRANJAS } from "@/lib/portal";

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;

const MOTIVOS = ["Primera consulta", "Control", "Revisión de exámenes", "Segunda opinión"];

export function FormularioPedirHora({
  accion,
  consulta,
  email,
}: {
  accion: Accion;
  consulta: string;
  email: string;
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const v = estado.valores;
  const e = estado.errores ?? {};
  const diasMarcados = v?.dias ? v.dias.split(",") : [];
  const franja = v?.franja ?? "cualquiera";

  return (
    <form action={enviar} className="space-y-5" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}

      <CampoTexto
        label="Motivo de la consulta"
        name="motivo"
        required
        list="motivos-solicitud"
        autoComplete="off"
        placeholder="Ej: Primera consulta por dolor de articulaciones"
        defaultValue={v?.motivo}
        error={e.motivo}
      />
      <datalist id="motivos-solicitud">
        {MOTIVOS.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>

      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-slate-700">¿Qué días te acomodan?</legend>
        <div className="grid grid-cols-6 gap-1.5">
          {DIAS_SEMANA.map((d) => (
            <label
              key={d.valor}
              className="cursor-pointer rounded-xl border border-slate-300 bg-superficie py-2.5 text-center text-sm font-semibold text-slate-700 transition has-checked:border-marca-500 has-checked:bg-marca-50 has-checked:text-marca-700 has-focus-visible:ring-2 has-focus-visible:ring-marca-500"
            >
              <input
                type="checkbox"
                name="dias"
                value={d.valor}
                defaultChecked={diasMarcados.includes(d.valor)}
                className="sr-only"
              />
              {d.corto}
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-sm text-slate-500">Si no marcas ninguno, cualquier día te sirve.</p>
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-slate-700">¿En qué horario?</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
          {FRANJAS.map((f) => (
            <label
              key={f.valor}
              className="cursor-pointer rounded-lg px-1.5 py-2.5 text-center text-sm font-semibold text-slate-600 transition has-checked:bg-superficie has-checked:text-marca-700 has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-marca-500"
            >
              <input
                type="radio"
                name="franja"
                value={f.valor}
                defaultChecked={franja === f.valor}
                className="sr-only"
              />
              {f.texto}
            </label>
          ))}
        </div>
        {e.franja && <p className="mt-1.5 text-sm text-red-600">{e.franja}</p>}
      </fieldset>

      <CampoArea
        label="Comentario (opcional)"
        name="comentario"
        rows={2}
        placeholder="Ej: puedo después de las 11:00"
        defaultValue={v?.comentario}
        error={e.comentario}
      />

      <div className="space-y-3 rounded-xl bg-slate-50 p-3.5">
        <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            name="acepta_recordatorios"
            defaultChecked={v ? v.acepta_recordatorios === "on" : false}
            className="mt-0.5 size-5 shrink-0 accent-marca-600"
          />
          <span>
            Quiero recibir recordatorios de mis controles por correo en <strong className="break-all">{email}</strong>.
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            name="autoriza_datos"
            defaultChecked={v?.autoriza_datos === "on"}
            aria-invalid={e.autoriza_datos ? true : undefined}
            className="mt-0.5 size-5 shrink-0 accent-marca-600"
          />
          <span>
            Autorizo a <strong>{consulta}</strong> a usar mis datos (nombre, RUT, teléfono y correo) para agendar
            mi atención.
          </span>
        </label>
        {e.autoriza_datos && <p className="text-sm text-red-600">{e.autoriza_datos}</p>}
      </div>

      <div className="space-y-2">
        <BotonEnviar enviando="Enviando…" className="w-full rounded-xl bg-marca-600 px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.97] disabled:opacity-60">
          Enviar solicitud
        </BotonEnviar>
        <p className="text-center text-sm text-slate-500">La consulta te confirmará el día y la hora exacta.</p>
      </div>
    </form>
  );
}
