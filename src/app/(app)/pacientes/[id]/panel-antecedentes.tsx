"use client";

import { useActionState, useState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, clasesBoton, clasesBotonSecundario } from "@/components/ui";
import {
  CAMPOS_ANTECEDENTES,
  CAMPOS_HABITOS,
  antecedentesFaltantes,
  antecedentesRegistrados,
  correspondeGineco,
  type FichaAntecedentes,
} from "@/lib/antecedentes";
import { estadoInicial, type EstadoFormulario } from "@/lib/formularios";

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;

const clasesCampo =
  "block w-full rounded-xl border border-slate-300 bg-superficie px-3 py-2 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100 aria-[invalid=true]:border-red-400";

const filas = (texto: string) => Math.min(8, Math.max(2, texto.split("\n").length + 1));

/**
 * Antecedentes del paciente, arriba de la ficha. Una vez registrados quedan
 * siempre a la vista; «Editar» abre el formulario en el mismo lugar.
 */
export function PanelAntecedentes({
  accion,
  ficha,
  sexo,
  actualizado,
}: {
  accion: Accion;
  ficha: FichaAntecedentes | null;
  sexo: string | null;
  actualizado: string | null;
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const registrados = antecedentesRegistrados(ficha);
  const [editando, setEditando] = useState(false);

  // Al guardar bien, vuelve a mostrar los antecedentes (ajuste durante el render, sin efecto).
  const [estadoVisto, setEstadoVisto] = useState(estado);
  if (estado !== estadoVisto) {
    setEstadoVisto(estado);
    if (estado.ok) setEditando(false);
  }

  const faltan = antecedentesFaltantes(ficha, sexo);
  const v = estado.ok ? undefined : estado.valores;
  const e = estado.errores ?? {};
  const valor = (campo: keyof FichaAntecedentes) => v?.[campo] ?? ficha?.[campo] ?? "";

  return (
    <section
      id="antecedentes"
      aria-labelledby="titulo-antecedentes"
      className="scroll-mt-20 rounded-2xl border border-slate-200 bg-superficie shadow-sm"
    >
      <div className="flex items-center justify-between gap-3 rounded-t-2xl border-b border-marca-200 bg-marca-50 px-3.5 py-2 sm:px-5">
        <h2 id="titulo-antecedentes" className="text-base font-semibold text-marca-800">
          Antecedentes
        </h2>
        <div className="flex items-center gap-3">
          {estado.ok && !editando && (
            <span role="status" className="text-sm font-medium text-emerald-700">
              {estado.ok}
            </span>
          )}
          {!editando && registrados.length > 0 && (
            <button
              type="button"
              onClick={() => setEditando(true)}
              className="rounded-lg border border-marca-200 bg-superficie px-3 py-1 text-sm font-semibold text-marca-700 transition hover:bg-marca-100 active:scale-[0.97]"
            >
              Editar
            </button>
          )}
        </div>
      </div>

      {editando ? (
        <form action={enviar} className="space-y-4 p-3.5 sm:p-5" noValidate>
          {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
          <div className="space-y-1.5">
            <label htmlFor="ant-alergias" className="block text-sm font-medium text-slate-700">
              Alergias
            </label>
            <input
              id="ant-alergias"
              name="alergias"
              autoComplete="off"
              placeholder="Ej: Sulfas. Si no tiene, déjalo vacío."
              defaultValue={valor("alergias")}
              aria-invalid={e.alergias ? true : undefined}
              className={clasesCampo}
            />
            {e.alergias && <p className="text-sm text-red-600">{e.alergias}</p>}
          </div>

          <div className="grid gap-4 @3xl:grid-cols-2">
            {CAMPOS_ANTECEDENTES.filter(
              (c) => c.campo !== "gineco_obstetricos" || correspondeGineco(sexo, ficha?.gineco_obstetricos),
            ).map((c) => (
              <div key={c.campo} className="space-y-1.5">
                <label htmlFor={`ant-${c.campo}`} className="block text-sm font-medium text-slate-700">
                  {c.titulo}
                </label>
                <textarea
                  id={`ant-${c.campo}`}
                  name={c.campo}
                  rows={filas(valor(c.campo))}
                  maxLength={c.max}
                  placeholder={c.placeholder}
                  defaultValue={valor(c.campo)}
                  aria-invalid={e[c.campo] ? true : undefined}
                  className={clasesCampo}
                />
                {e[c.campo] && <p className="text-sm text-red-600">{e[c.campo]}</p>}
              </div>
            ))}
          </div>

          <fieldset>
            <legend className="mb-1.5 block text-sm font-medium text-slate-700">Hábitos</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {CAMPOS_HABITOS.map((h) => (
                <label key={h.campo} className="block space-y-1">
                  <span className="block text-xs font-medium text-slate-500">{h.titulo}</span>
                  <input
                    name={h.campo}
                    autoComplete="off"
                    maxLength={h.max}
                    placeholder={h.placeholder}
                    defaultValue={valor(h.campo)}
                    className={clasesCampo}
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button type="button" onClick={() => setEditando(false)} className={clasesBotonSecundario}>
              Cancelar
            </button>
            <BotonEnviar>Guardar antecedentes</BotonEnviar>
          </div>
        </form>
      ) : registrados.length ? (
        <div className="p-3.5 sm:p-5">
          <dl className="grid gap-x-6 gap-y-3 @3xl:grid-cols-2">
            {registrados.map((r) => (
              <div key={r.campo} className={r.campo === "diagnosticos" ? "@3xl:col-span-2" : ""}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{r.titulo}</dt>
                <dd
                  className={`mt-0.5 whitespace-pre-wrap text-[15px] ${
                    r.campo === "diagnosticos" ? "font-semibold text-slate-900" : "text-slate-800"
                  }`}
                >
                  {r.texto}
                </dd>
              </div>
            ))}
          </dl>
          {(faltan.length > 0 || actualizado) && (
            <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
              {faltan.length > 0 && (
                <>
                  Sin registrar: {faltan.join(", ")}.{" "}
                  <button
                    type="button"
                    onClick={() => setEditando(true)}
                    className="font-semibold text-marca-700 underline-offset-2 hover:underline"
                  >
                    Completar
                  </button>
                  {actualizado && " · "}
                </>
              )}
              {actualizado && `Actualizado el ${actualizado}`}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <p className="text-sm text-slate-600">
            Aún no hay antecedentes. Registra los mórbidos, quirúrgicos, familiares, laborales y hábitos: quedarán a la
            vista cada vez que abras la ficha.
          </p>
          <button type="button" onClick={() => setEditando(true)} className={`${clasesBoton} shrink-0`}>
            Registrar antecedentes
          </button>
        </div>
      )}
    </section>
  );
}
