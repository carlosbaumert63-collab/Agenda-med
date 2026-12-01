"use client";

import { useState, useTransition } from "react";
import { VISTAS_AGENDA, type VistaAgenda } from "@/lib/agenda";
import { Opcion } from "@/components/selector-tema";
import { guardarVistaAgenda } from "./actions";

export function SelectorVista({ inicial }: { inicial: VistaAgenda }) {
  const [vista, setVista] = useState<VistaAgenda>(inicial);
  const [guardando, iniciar] = useTransition();

  return (
    <div className="space-y-2">
      <div role="radiogroup" aria-label="Vista inicial de la agenda" className="grid grid-cols-4 gap-2">
        {VISTAS_AGENDA.map((v) => (
          <Opcion
            key={v.valor}
            activa={vista === v.valor}
            onClick={() => {
              setVista(v.valor);
              iniciar(() => guardarVistaAgenda(v.valor));
            }}
          >
            {v.texto}
          </Opcion>
        ))}
      </div>
      <p className="text-sm text-slate-500" role="status">
        {guardando ? "Guardando…" : "La agenda se abrirá en esta vista. Puedes cambiarla en cualquier momento desde la agenda."}
      </p>
    </div>
  );
}
