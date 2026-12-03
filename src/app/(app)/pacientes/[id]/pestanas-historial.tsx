"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type Pestana = { id: string; titulo: string; contenido: ReactNode };

/** Historial del paciente en pestañas: consultas previas, exámenes, recetas y órdenes, citas. */
export function PestanasHistorial({ pestanas }: { pestanas: Pestana[] }) {
  const [activa, setActiva] = useState(pestanas[0]?.id);
  const base = useId();
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  function teclado(e: KeyboardEvent, i: number) {
    const n = pestanas.length;
    const destino =
      e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (destino < 0) return;
    e.preventDefault();
    setActiva(pestanas[destino].id);
    botones.current[destino]?.focus();
  }

  return (
    <section id="historial" aria-labelledby={`${base}-titulo`} className="scroll-mt-20 space-y-3">
      <h2 id={`${base}-titulo`} className="sr-only">
        Historial del paciente
      </h2>
      <div
        role="tablist"
        aria-label="Historial del paciente"
        className="grid grid-cols-4 gap-1 rounded-2xl border border-slate-200 bg-superficie p-1 shadow-sm"
      >
        {pestanas.map((p, i) => {
          const seleccionada = p.id === activa;
          return (
            <button
              key={p.id}
              ref={(el) => {
                botones.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${p.id}`}
              aria-controls={`${base}-panel-${p.id}`}
              aria-selected={seleccionada}
              tabIndex={seleccionada ? 0 : -1}
              onClick={() => setActiva(p.id)}
              onKeyDown={(e) => teclado(e, i)}
              className={`flex min-h-11 items-center justify-center rounded-xl px-1.5 py-1.5 text-center text-[13px] font-semibold leading-tight transition sm:text-sm ${
                seleccionada ? "bg-marca-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {p.titulo}
            </button>
          );
        })}
      </div>
      {pestanas.map((p) => (
        <div
          key={p.id}
          role="tabpanel"
          id={`${base}-panel-${p.id}`}
          aria-labelledby={`${base}-tab-${p.id}`}
          hidden={p.id !== activa}
          className="space-y-3 sm:space-y-4"
        >
          {p.contenido}
        </div>
      ))}
    </section>
  );
}
