"use client";

import Link from "next/link";
import { useActionState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoArea, CampoSelect, CampoTexto, clasesBotonSecundario } from "@/components/ui";
import { DURACIONES } from "@/lib/agenda";
import { CLASES_COLOR, COLORES_CITA, type ColorCita, type Etiquetas } from "@/lib/colores";
import { estadoInicial, type EstadoFormulario } from "@/lib/formularios";
import { ATRAS } from "@/components/transicion";

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;

export type ValoresCita = {
  fecha: string;
  hora: string;
  duracion_min: number;
  motivo: string;
  notas: string;
  color: string;
};

const MOTIVOS = ["Control", "Primera consulta", "Revisión de exámenes", "Infiltración", "Procedimiento"];

export function FormularioCita({
  accion,
  inicial,
  control,
  volverA,
  textoBoton,
  etiquetas = {},
}: {
  accion: Accion;
  inicial: ValoresCita;
  /** Control pendiente que esta cita puede cumplir. */
  control?: { id: string; descripcion: string; marcado: boolean } | null;
  volverA: string;
  textoBoton: string;
  /** Nombres de los colores definidos en «Consulta». */
  etiquetas?: Etiquetas;
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const v = estado.valores;
  const e = estado.errores ?? {};
  const valor = (campo: keyof ValoresCita) => v?.[campo] ?? String(inicial[campo] ?? "");
  const duracionesOpciones = DURACIONES.includes(Number(valor("duracion_min")) as (typeof DURACIONES)[number])
    ? DURACIONES
    : [...DURACIONES, Number(valor("duracion_min"))].sort((a, b) => a - b);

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
        <CampoTexto label="Fecha" name="fecha" type="date" required defaultValue={valor("fecha")} error={e.fecha} />
        <CampoTexto
          label="Hora"
          name="hora"
          type="time"
          step={300}
          required
          defaultValue={valor("hora")}
          error={e.hora}
        />
      </div>
      <CampoSelect
        label="Duración"
        name="duracion_min"
        defaultValue={valor("duracion_min")}
        error={e.duracion_min}
        opciones={duracionesOpciones.map((d) => ({ valor: String(d), texto: `${d} minutos` }))}
      />
      <CampoTexto
        label="Motivo"
        name="motivo"
        list="motivos-cita"
        autoComplete="off"
        placeholder="Ej: Control"
        defaultValue={valor("motivo")}
        error={e.motivo}
      />
      <datalist id="motivos-cita">
        {MOTIVOS.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-slate-700">Color en la agenda</legend>
        <div className="flex flex-wrap gap-1.5">
          {[{ clave: "", nombre: "Sin color" }, ...COLORES_CITA].map((c) => {
            const texto = c.clave ? (etiquetas[c.clave as ColorCita] ?? c.nombre) : c.nombre;
            return (
              <label
                key={c.clave || "ninguno"}
                className="flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-superficie py-1 pl-1.5 pr-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 has-checked:border-marca-500 has-checked:bg-marca-50 has-checked:text-marca-800 has-focus-visible:ring-2 has-focus-visible:ring-marca-500"
              >
                <input
                  type="radio"
                  name="color"
                  value={c.clave}
                  defaultChecked={valor("color") === c.clave}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`size-4 rounded-full ${c.clave ? CLASES_COLOR[c.clave as ColorCita].punto : "border-2 border-dashed border-slate-300"}`}
                />
                {texto}
              </label>
            );
          })}
        </div>
        {!Object.keys(etiquetas).length && (
          <p className="mt-1.5 text-xs text-slate-500">El médico puede ponerle nombre a cada color en «Consulta».</p>
        )}
      </fieldset>
      <CampoArea
        label="Notas para la agenda"
        name="notas"
        rows={2}
        placeholder="Ej: viene con resultados de exámenes"
        defaultValue={valor("notas")}
        error={e.notas}
      />

      {control && (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-marca-200 bg-marca-50 p-3.5">
          <input
            type="checkbox"
            name="control_id"
            value={control.id}
            defaultChecked={v ? v.control_id === control.id : control.marcado}
            className="mt-0.5 size-5 shrink-0 accent-marca-600"
          />
          <span className="text-sm text-slate-700">
            <span className="block font-semibold text-slate-900">Esta cita es su próximo control</span>
            {control.descripcion}
          </span>
        </label>
      )}

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
        <Link transitionTypes={ATRAS} href={volverA} className={clasesBotonSecundario}>
          Cancelar
        </Link>
        <BotonEnviar>{textoBoton}</BotonEnviar>
      </div>
    </form>
  );
}
