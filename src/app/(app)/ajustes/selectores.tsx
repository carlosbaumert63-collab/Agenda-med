"use client";

import { useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { VISTAS_AGENDA, type VistaAgenda } from "@/lib/agenda";
import { guardarPreferencia, leerPreferencia, type PreferenciaTema } from "@/lib/tema";
import { guardarVistaAgenda } from "./actions";

function Opcion({
  activa,
  onClick,
  children,
  icono,
}: {
  activa: boolean;
  onClick: () => void;
  children: ReactNode;
  icono?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={activa}
      onClick={onClick}
      className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-sm font-semibold transition ${
        activa
          ? "border-marca-500 bg-marca-50 text-marca-700 ring-2 ring-marca-500/30"
          : "border-slate-200 bg-superficie text-slate-700 hover:bg-slate-50"
      }`}
    >
      {icono}
      {children}
    </button>
  );
}

const ICONOS: Record<PreferenciaTema, ReactNode> = {
  claro: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-6" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
    </svg>
  ),
  oscuro: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-6" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" strokeLinejoin="round" />
    </svg>
  ),
  auto: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-6" aria-hidden="true">
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M12 6.5a5.5 5.5 0 0 0 0 11Z" fill="currentColor" stroke="none" />
    </svg>
  ),
};

function suscribirTema(aviso: () => void) {
  window.addEventListener("agenda-med-tema", aviso);
  window.addEventListener("storage", aviso);
  return () => {
    window.removeEventListener("agenda-med-tema", aviso);
    window.removeEventListener("storage", aviso);
  };
}

export function SelectorTema() {
  // La preferencia vive en este dispositivo (localStorage); en el servidor no se conoce.
  const tema = useSyncExternalStore<PreferenciaTema | null>(suscribirTema, leerPreferencia, () => null);
  const elegir = (p: PreferenciaTema) => guardarPreferencia(p);

  return (
    <div role="radiogroup" aria-label="Tema de la pantalla" className="grid grid-cols-3 gap-2">
      <Opcion activa={tema === "claro"} onClick={() => elegir("claro")} icono={ICONOS.claro}>
        Claro
      </Opcion>
      <Opcion activa={tema === "oscuro"} onClick={() => elegir("oscuro")} icono={ICONOS.oscuro}>
        Oscuro
      </Opcion>
      <Opcion activa={tema === "auto"} onClick={() => elegir("auto")} icono={ICONOS.auto}>
        Automático
      </Opcion>
    </div>
  );
}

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
