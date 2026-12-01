"use client";

import { useTransition } from "react";
import { ESTADOS_CITA, type EstadoCita } from "@/lib/agenda";

const BOTONES: { estado: EstadoCita; texto: string; clases: string; pregunta?: string }[] = [
  { estado: "confirmada", texto: "Confirmada", clases: "border-sky-200 text-sky-800 hover:bg-sky-50" },
  { estado: "atendida", texto: "Atendida", clases: "border-emerald-200 text-emerald-800 hover:bg-emerald-50" },
  { estado: "no_asistio", texto: "No asistió", clases: "border-amber-200 text-amber-900 hover:bg-amber-50" },
  {
    estado: "cancelada",
    texto: "Cancelar cita",
    clases: "border-red-200 text-red-700 hover:bg-red-50",
    pregunta: "¿Cancelar esta cita? Si era un control, quedará pendiente para volver a agendarlo.",
  },
];

export function AccionesEstado({
  estado,
  cambiar,
}: {
  estado: EstadoCita;
  cambiar: (estado: EstadoCita) => Promise<void>;
}) {
  const [pendiente, iniciar] = useTransition();

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {BOTONES.filter((b) => b.estado !== estado).map((b) => (
          <button
            key={b.estado}
            type="button"
            disabled={pendiente}
            onClick={() => {
              if (b.pregunta && !confirm(b.pregunta)) return;
              iniciar(() => cambiar(b.estado));
            }}
            className={`rounded-xl border bg-superficie px-3 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${b.clases}`}
          >
            {b.texto}
          </button>
        ))}
      </div>
      {estado !== "agendada" && (
        <button
          type="button"
          disabled={pendiente}
          onClick={() => iniciar(() => cambiar("agendada"))}
          className="w-full rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-60"
        >
          Volver a «{ESTADOS_CITA.agendada.texto}»
        </button>
      )}
      {pendiente && (
        <p role="status" className="text-center text-sm text-slate-500">
          Guardando…
        </p>
      )}
    </div>
  );
}

export function BotonEliminarCita({ eliminar }: { eliminar: () => Promise<void> }) {
  const [pendiente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendiente}
      onClick={() => {
        if (confirm("¿Eliminar esta cita de la agenda? Esta acción no se puede deshacer.")) iniciar(() => eliminar());
      }}
      className="rounded-xl px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
    >
      {pendiente ? "Eliminando…" : "Eliminar cita"}
    </button>
  );
}
