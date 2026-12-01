"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { ATRAS } from "@/components/transicion";
import { Aviso, CampoArea, CampoSelect, CampoTexto, clasesBotonSecundario } from "@/components/ui";
import { estadoInicial, type EstadoFormulario } from "@/lib/formularios";
import { CATALOGO_MEDICAMENTOS, VIGENCIAS_MESES, type ItemReceta } from "@/lib/medicamentos";

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;
type Fila = ItemReceta & { clave: number };

let siguienteClave = 0;
const nuevaFila = (item?: Partial<ItemReceta>): Fila => ({
  medicamento: item?.medicamento ?? "",
  indicacion: item?.indicacion ?? "",
  cantidad: item?.cantidad ?? "",
  clave: siguienteClave++,
});

const clasesInput =
  "block w-full rounded-xl border border-slate-300 bg-superficie px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100 aria-[invalid=true]:border-red-400";

export function FormularioReceta({
  accion,
  inicial,
  hoy,
  hayFirma,
  volverA,
}: {
  accion: Accion;
  inicial: {
    items: ItemReceta[];
    diagnostico: string;
    indicaciones: string;
    cronica: boolean;
    vigencia_meses: number;
  };
  hoy: string;
  hayFirma: boolean;
  volverA: string;
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const v = estado.valores;
  const e = estado.errores ?? {};
  const [filas, setFilas] = useState<Fila[]>(() =>
    inicial.items.length ? inicial.items.map((i) => nuevaFila(i)) : [nuevaFila()],
  );
  const [cronica, setCronica] = useState(v ? v.cronica === "on" : inicial.cronica);

  const cambiar = (clave: number, campo: keyof ItemReceta, valor: string) =>
    setFilas((actual) =>
      actual.map((f) => {
        if (f.clave !== clave) return f;
        const nueva = { ...f, [campo]: valor };
        // Al elegir un medicamento del catálogo, sugiere su indicación si está vacía.
        if (campo === "medicamento" && !f.indicacion.trim()) {
          const delCatalogo = CATALOGO_MEDICAMENTOS.find((m) => m.nombre === valor);
          if (delCatalogo) nueva.indicacion = delCatalogo.indicacion;
        }
        return nueva;
      }),
    );

  return (
    <form action={enviar} className="space-y-5" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}

      <fieldset className="space-y-3">
        <legend className="mb-1 text-base font-semibold text-slate-900">Medicamentos</legend>
        {e.medicamentos && <p className="text-sm text-red-600">{e.medicamentos}</p>}
        {filas.map((f, i) => (
          <div key={f.clave} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">{i + 1}.</span>
              {filas.length > 1 && (
                <button
                  type="button"
                  onClick={() => setFilas((actual) => actual.filter((x) => x.clave !== f.clave))}
                  className="rounded-lg px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Quitar
                </button>
              )}
            </div>
            <label className="block">
              <span className="sr-only">Medicamento {i + 1}</span>
              <input
                name="medicamento"
                list="catalogo-medicamentos"
                autoComplete="off"
                placeholder="Medicamento, dosis y forma (ej: Metotrexato 2,5 mg comprimidos)"
                value={f.medicamento}
                onChange={(ev) => cambiar(f.clave, "medicamento", ev.target.value)}
                aria-invalid={e[`medicamento_${i}`] ? true : undefined}
                className={clasesInput}
              />
            </label>
            {e[`medicamento_${i}`] && <p className="text-sm text-red-600">{e[`medicamento_${i}`]}</p>}
            <label className="block">
              <span className="sr-only">Indicación {i + 1}</span>
              <textarea
                name="indicacion"
                rows={2}
                placeholder="Indicación: cuánto, cada cuánto y por cuánto tiempo"
                value={f.indicacion}
                onChange={(ev) => cambiar(f.clave, "indicacion", ev.target.value)}
                aria-invalid={e[`indicacion_${i}`] ? true : undefined}
                className={clasesInput}
              />
            </label>
            {e[`indicacion_${i}`] && <p className="text-sm text-red-600">{e[`indicacion_${i}`]}</p>}
            <label className="block">
              <span className="sr-only">Cantidad {i + 1}</span>
              <input
                name="cantidad"
                autoComplete="off"
                placeholder="Cantidad (opcional, ej: 3 cajas)"
                value={f.cantidad}
                onChange={(ev) => cambiar(f.clave, "cantidad", ev.target.value)}
                className={clasesInput}
              />
            </label>
          </div>
        ))}
        <datalist id="catalogo-medicamentos">
          {CATALOGO_MEDICAMENTOS.map((m) => (
            <option key={m.nombre} value={m.nombre} />
          ))}
        </datalist>
        {filas.length < 12 && (
          <button
            type="button"
            onClick={() => setFilas((actual) => [...actual, nuevaFila()])}
            className={`${clasesBotonSecundario} w-full py-2.5`}
          >
            + Agregar medicamento
          </button>
        )}
        <p className="text-sm text-slate-500">
          Al elegir un medicamento de la lista se sugiere una indicación: complétala (los «__» marcan lo que falta).
        </p>
      </fieldset>

      <CampoTexto
        label="Diagnóstico (opcional, aparece en la receta)"
        name="diagnostico"
        placeholder="Ej: Artritis reumatoide"
        defaultValue={v?.diagnostico ?? inicial.diagnostico}
        error={e.diagnostico}
      />
      <CampoArea
        label="Indicaciones generales (opcional)"
        name="indicaciones"
        rows={2}
        placeholder="Ej: Control con exámenes en 3 meses"
        defaultValue={v?.indicaciones ?? inicial.indicaciones}
        error={e.indicaciones}
      />

      <div className="space-y-3 rounded-xl border border-marca-200 bg-marca-50 p-3.5">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="cronica"
            checked={cronica}
            onChange={(ev) => setCronica(ev.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-marca-600"
          />
          <span className="text-sm text-slate-700">
            <span className="block font-semibold text-slate-900">Receta de uso crónico</span>
            Aparecerá en «Recetas por vencer» antes de que se cumpla su vigencia.
          </span>
        </label>
        {cronica ? (
          <CampoSelect
            label="Vigencia"
            name="vigencia_meses"
            defaultValue={v?.vigencia_meses ?? String(inicial.vigencia_meses)}
            error={e.vigencia_meses}
            opciones={VIGENCIAS_MESES.map((m) => ({ valor: String(m), texto: m === 1 ? "1 mes" : `${m} meses` }))}
          />
        ) : (
          <input type="hidden" name="vigencia_meses" value={String(inicial.vigencia_meses)} />
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto
          label="Fecha de la receta"
          name="fecha"
          type="date"
          required
          defaultValue={v?.fecha ?? hoy}
          error={e.fecha}
        />
        {hayFirma ? (
          <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-slate-200 px-3.5 py-3">
            <input
              type="checkbox"
              name="con_firma"
              defaultChecked={v?.con_firma === "on"}
              className="size-5 shrink-0 accent-marca-600"
            />
            <span className="text-sm font-medium text-slate-800">Incluir mi firma y timbre en el PDF</span>
          </label>
        ) : (
          <p className="self-end text-sm text-slate-500">
            El PDF trae una línea para firmar a mano. Puedes subir tu firma en «Consulta».
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
        <Link transitionTypes={ATRAS} href={volverA} className={clasesBotonSecundario}>
          Cancelar
        </Link>
        <BotonEnviar enviando="Guardando…">Guardar receta</BotonEnviar>
      </div>
    </form>
  );
}
