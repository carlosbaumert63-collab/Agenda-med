"use client";

import { useMemo, useState } from "react";
import { AccionesPdf } from "@/components/acciones-pdf";
import { urlDocumento, type Documento } from "@/lib/documentos";
import { EXAMENES_FRECUENTES, listaDeExamenes } from "@/lib/examenes";
import { normalizar } from "@/lib/medicamentos";
import { registrarDocumento } from "../../actions";

const clasesInput =
  "block w-full rounded-xl border border-slate-300 bg-superficie px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100";

export function FormularioOrden({
  pacienteId,
  archivo,
  inicial,
  hoy,
  hayFirma,
}: {
  pacienteId: string;
  archivo: string;
  inicial: { examenes: string[]; diagnostico: string };
  hoy: string;
  hayFirma: boolean;
}) {
  const [examenes, setExamenes] = useState(inicial.examenes.join("\n"));
  const [diagnostico, setDiagnostico] = useState(inicial.diagnostico);
  const [indicaciones, setIndicaciones] = useState("");
  const [fecha, setFecha] = useState(hoy);
  const [firma, setFirma] = useState(false);

  const lista = listaDeExamenes(examenes);
  const presentes = new Set(lista.map(normalizar));
  const agregar = (examen: string) =>
    setExamenes((actual) => (actual.trim() ? `${actual.trimEnd()}\n${examen}` : examen));

  const documento = useMemo(
    (): Documento => ({
      tipo: "orden_examenes",
      fecha,
      datos: {
        examenes: lista.map((e) => e.slice(0, 150)).slice(0, 40),
        diagnostico: diagnostico.trim() || undefined,
        indicaciones: indicaciones.trim() || undefined,
        firma: firma || undefined,
      },
    }),
    [lista, fecha, diagnostico, indicaciones, firma],
  );
  const url = urlDocumento(pacienteId, documento);

  return (
    <div className="space-y-4">
      <label className="block space-y-1.5">
        <span className="block text-sm font-medium text-slate-700">Exámenes (uno por línea)</span>
        <textarea
          rows={Math.max(4, lista.length + 1)}
          value={examenes}
          onChange={(e) => setExamenes(e.target.value)}
          placeholder={"Hemograma\nVHS\nPCR"}
          className={clasesInput}
        />
      </label>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Agregar exámenes frecuentes">
        {EXAMENES_FRECUENTES.filter((e) => !presentes.has(normalizar(e))).map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => agregar(e)}
            className="rounded-full border border-marca-200 bg-marca-50 px-2.5 py-1 text-sm font-medium text-marca-700 hover:bg-marca-100"
          >
            + {e}
          </button>
        ))}
      </div>
      <label className="block space-y-1.5">
        <span className="block text-sm font-medium text-slate-700">Diagnóstico o hipótesis (opcional)</span>
        <input value={diagnostico} onChange={(e) => setDiagnostico(e.target.value)} maxLength={300} className={clasesInput} />
      </label>
      <label className="block space-y-1.5">
        <span className="block text-sm font-medium text-slate-700">Indicaciones (opcional)</span>
        <input
          value={indicaciones}
          onChange={(e) => setIndicaciones(e.target.value)}
          maxLength={500}
          placeholder="Ej: Ayuno de 8 horas"
          className={clasesInput}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="block text-sm font-medium text-slate-700">Fecha</span>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value || hoy)} className={clasesInput} />
        </label>
        {hayFirma && (
          <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-slate-200 px-3.5 py-2.5">
            <input
              type="checkbox"
              checked={firma}
              onChange={(e) => setFirma(e.target.checked)}
              className="size-5 shrink-0 accent-marca-600"
            />
            <span className="text-sm font-medium text-slate-800">Incluir mi firma y timbre</span>
          </label>
        )}
      </div>
      {lista.length ? (
        <AccionesPdf
          url={url}
          nombreArchivo={archivo}
          alUsar={() => {
            // Queda en el historial del paciente («Recetas y órdenes»).
            void registrarDocumento(pacienteId, documento);
          }}
        />
      ) : (
        <p className="text-sm text-slate-500">Agrega al menos un examen para generar la orden.</p>
      )}
    </div>
  );
}
