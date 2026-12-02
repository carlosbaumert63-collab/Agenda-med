"use client";

import Link from "next/link";
import { useState } from "react";
import { clasesBoton, clasesBotonSecundario } from "@/components/ui";
import {
  DIAS_PRUEBA,
  MESES_GRATIS_ANUAL,
  PLANES,
  mensualConPagoAnual,
  precioAnual,
  precioFundador,
} from "@/lib/planes";
import { formatearPesos } from "@/lib/portal";

type Periodo = "mensual" | "anual";

function Check() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" className="mt-0.5 size-4 shrink-0 text-marca-600" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Tarjetas de los planes con el selector de pago mensual o anual. */
export function SelectorPlanes() {
  const [periodo, setPeriodo] = useState<Periodo>("mensual");

  return (
    <div className="space-y-5">
      <div className="flex justify-center">
        <fieldset className="inline-grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          <legend className="sr-only">Forma de pago</legend>
          {(
            [
              ["mensual", "Pago mensual"],
              ["anual", `Pago anual · ${MESES_GRATIS_ANUAL} meses gratis`],
            ] as const
          ).map(([valor, texto]) => (
            <label
              key={valor}
              className="cursor-pointer rounded-lg px-3 py-2 text-center text-sm font-semibold text-slate-600 transition has-checked:bg-superficie has-checked:text-marca-700 has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-marca-500 sm:px-4"
            >
              <input
                type="radio"
                name="periodo"
                value={valor}
                checked={periodo === valor}
                onChange={() => setPeriodo(valor)}
                className="sr-only"
              />
              {texto}
            </label>
          ))}
        </fieldset>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {PLANES.map((plan) => {
          const precio = periodo === "mensual" ? plan.mensual : mensualConPagoAnual(plan.mensual);
          return (
            <section
              key={plan.id}
              aria-labelledby={`plan-${plan.id}`}
              className={`relative flex flex-col rounded-2xl border bg-superficie p-5 shadow-sm sm:p-6 ${
                plan.destacado ? "border-marca-500 ring-1 ring-marca-500" : "border-slate-200"
              }`}
            >
              {plan.destacado && (
                <span className="absolute -top-3 left-5 rounded-full bg-marca-600 px-3 py-0.5 text-xs font-semibold text-white">
                  El más completo
                </span>
              )}
              <h2 id={`plan-${plan.id}`} className="text-lg font-bold text-slate-900">
                {plan.nombre}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{plan.resumen}</p>

              <p className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-bold tracking-tight text-slate-900 tabular-nums">{formatearPesos(precio)}</span>
                <span className="text-sm text-slate-500">al mes</span>
              </p>
              <p className="mt-1 min-h-5 text-sm text-slate-500">
                {periodo === "anual" ? (
                  <>
                    {formatearPesos(precioAnual(plan.mensual))} al año · ahorras{" "}
                    {formatearPesos(plan.mensual * MESES_GRATIS_ANUAL)}
                  </>
                ) : (
                  "IVA incluido · sin contrato"
                )}
              </p>
              <p className="mt-2 inline-flex self-start rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                Precio fundador: {formatearPesos(precioFundador(plan.mensual))} al mes, de por vida
              </p>

              <div className="mt-5 flex-1 border-t border-slate-100 pt-4">
                {plan.intro && <p className="mb-2 text-sm font-semibold text-slate-900">{plan.intro}</p>}
                <ul className="space-y-2">
                  {plan.incluye.map((item) => (
                    <li key={item} className="flex gap-2.5 text-sm text-slate-700">
                      <Check />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/registro?modo=medico"
                className={`${plan.destacado ? clasesBoton : clasesBotonSecundario} mt-6 w-full`}
              >
                Probar {DIAS_PRUEBA} días gratis
              </Link>
            </section>
          );
        })}
      </div>
    </div>
  );
}
