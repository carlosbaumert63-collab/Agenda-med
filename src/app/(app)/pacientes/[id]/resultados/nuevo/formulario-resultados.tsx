"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { ATRAS } from "@/components/transicion";
import { Aviso, CampoTexto, clasesBotonSecundario } from "@/components/ui";
import { EXAMENES_CON_VALOR } from "@/lib/examenes";
import { estadoInicial, type EstadoFormulario } from "@/lib/formularios";

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;
type Fila = { clave: number; examen: string; valor: string; unidad: string };

let siguiente = 0;
const fila = (examen = "", unidad = ""): Fila => ({ clave: siguiente++, examen, valor: "", unidad });

const clasesInput =
  "block w-full rounded-lg border border-slate-300 bg-superficie px-2.5 py-2 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100 aria-[invalid=true]:border-red-400";

export function FormularioResultados({
  accion,
  hoy,
  sugeridos,
  volverA,
}: {
  accion: Accion;
  hoy: string;
  sugeridos: { examen: string; unidad: string }[];
  volverA: string;
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const e = estado.errores ?? {};
  const [filas, setFilas] = useState<Fila[]>(() =>
    sugeridos.length ? sugeridos.map((s) => fila(s.examen, s.unidad)) : [fila()],
  );

  const cambiar = (clave: number, campo: "examen" | "valor" | "unidad", valor: string) =>
    setFilas((actual) =>
      actual.map((f) => {
        if (f.clave !== clave) return f;
        const nueva = { ...f, [campo]: valor };
        if (campo === "examen" && !f.unidad) {
          const conocido = EXAMENES_CON_VALOR.find((x) => x.nombre === valor);
          if (conocido) nueva.unidad = conocido.unidad;
        }
        return nueva;
      }),
    );

  return (
    <form action={enviar} className="space-y-4" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <CampoTexto
        label="Fecha del examen"
        name="fecha"
        type="date"
        max={hoy}
        required
        defaultValue={estado.valores?.fecha ?? hoy}
        error={e.fecha}
      />

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium text-slate-700">Resultados (deja en blanco los que no tengas)</legend>
        {e.filas && <p className="text-sm text-red-600">{e.filas}</p>}
        <div className="grid grid-cols-[1fr_5.5rem_4.5rem] gap-2 px-0.5 text-xs font-medium text-slate-500">
          <span>Examen</span>
          <span>Valor</span>
          <span>Unidad</span>
        </div>
        {filas.map((f, i) => (
          <div key={f.clave} className="space-y-1">
            <div className="grid grid-cols-[1fr_5.5rem_4.5rem] gap-2">
              <input
                name="examen"
                list="examenes-con-valor"
                aria-label={`Examen ${i + 1}`}
                value={f.examen}
                onChange={(ev) => cambiar(f.clave, "examen", ev.target.value)}
                placeholder="Ej: Hemoglobina"
                aria-invalid={e[`examen_${i}`] ? true : undefined}
                className={clasesInput}
              />
              <input
                name="valor"
                inputMode="decimal"
                aria-label={`Valor de ${f.examen || `examen ${i + 1}`}`}
                value={f.valor}
                onChange={(ev) => cambiar(f.clave, "valor", ev.target.value)}
                placeholder="0,0"
                aria-invalid={e[`valor_${i}`] ? true : undefined}
                className={`${clasesInput} text-right`}
              />
              <input
                name="unidad"
                aria-label={`Unidad de ${f.examen || `examen ${i + 1}`}`}
                value={f.unidad}
                onChange={(ev) => cambiar(f.clave, "unidad", ev.target.value)}
                className={`${clasesInput} px-2 text-sm`}
              />
            </div>
            {(e[`examen_${i}`] || e[`valor_${i}`] || e[`unidad_${i}`]) && (
              <p className="text-sm text-red-600">{e[`examen_${i}`] ?? e[`valor_${i}`] ?? e[`unidad_${i}`]}</p>
            )}
          </div>
        ))}
        <datalist id="examenes-con-valor">
          {EXAMENES_CON_VALOR.map((x) => (
            <option key={x.nombre} value={x.nombre} />
          ))}
        </datalist>
        {filas.length < 30 && (
          <button
            type="button"
            onClick={() => setFilas((actual) => [...actual, fila()])}
            className={`${clasesBotonSecundario} w-full py-2`}
          >
            + Agregar examen
          </button>
        )}
      </fieldset>

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
        <Link transitionTypes={ATRAS} href={volverA} className={clasesBotonSecundario}>
          Cancelar
        </Link>
        <BotonEnviar>Guardar resultados</BotonEnviar>
      </div>
    </form>
  );
}
