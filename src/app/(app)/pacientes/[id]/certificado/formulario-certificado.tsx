"use client";

import { useMemo, useState } from "react";
import { AccionesPdf } from "@/components/acciones-pdf";
import { urlDocumento, type Documento } from "@/lib/documentos";
import { registrarDocumento } from "../../actions";
import { PLANTILLAS_CERTIFICADO, faltaCompletar, type IdPlantillaCertificado } from "@/lib/certificados";

const clasesInput =
  "block w-full rounded-xl border border-slate-300 bg-superficie px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100";

/** «2026-12-02» -> «2 de diciembre de 2026» (sin depender de la zona horaria). */
function fechaLarga(fecha: string): string {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(a, m - 1, d)),
  );
}

export function FormularioCertificado({
  pacienteId,
  paciente,
  archivo,
  hoy,
  hayFirma,
  diagnosticoFicha,
}: {
  pacienteId: string;
  paciente: { nombre: string; rut: string };
  archivo: string;
  hoy: string;
  hayFirma: boolean;
  diagnosticoFicha: string;
}) {
  const [plantilla, setPlantilla] = useState<IdPlantillaCertificado>("asistencia");
  const [fecha, setFecha] = useState(hoy);
  const armar = (id: IdPlantillaCertificado, f: string) =>
    PLANTILLAS_CERTIFICADO.find((p) => p.id === id)!.texto({ ...paciente, fecha: fechaLarga(f) });
  const [texto, setTexto] = useState(() => armar("asistencia", hoy));
  const [conDiagnostico, setConDiagnostico] = useState(false);
  const [diagnostico, setDiagnostico] = useState(diagnosticoFicha);
  const [firma, setFirma] = useState(false);

  const elegir = (id: IdPlantillaCertificado) => {
    setPlantilla(id);
    setTexto(armar(id, fecha));
  };

  const documento = useMemo(
    (): Documento => ({
      tipo: "certificado",
      fecha,
      datos: {
        texto: texto.trim(),
        plantilla,
        diagnostico: (conDiagnostico && diagnostico.trim()) || undefined,
        firma: firma || undefined,
      },
    }),
    [texto, fecha, plantilla, conDiagnostico, diagnostico, firma],
  );
  const url = urlDocumento(pacienteId, documento);

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-slate-700">Tipo de certificado</legend>
        <div className="flex flex-wrap gap-1.5">
          {PLANTILLAS_CERTIFICADO.map((p) => (
            <label
              key={p.id}
              className="cursor-pointer rounded-full border border-slate-200 bg-superficie px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 has-checked:border-marca-500 has-checked:bg-marca-50 has-checked:text-marca-800 has-focus-visible:ring-2 has-focus-visible:ring-marca-500"
            >
              <input
                type="radio"
                name="plantilla"
                value={p.id}
                checked={plantilla === p.id}
                onChange={() => elegir(p.id)}
                className="sr-only"
              />
              {p.nombre}
            </label>
          ))}
        </div>
        {plantilla === "reposo" && (
          <p className="mt-2 text-xs text-slate-500">
            Para ausencias al trabajo se requiere licencia médica; este certificado sirve para estudios u otros fines.
          </p>
        )}
      </fieldset>

      <label className="block space-y-1.5">
        <span className="block text-sm font-medium text-slate-700">Texto del certificado</span>
        <textarea
          rows={7}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={3000}
          placeholder="Certifico que…"
          className={`${clasesInput} leading-relaxed`}
        />
        {faltaCompletar(texto) && (
          <span className="block text-sm text-amber-700">Completa los espacios marcados con «__» antes de imprimir.</span>
        )}
      </label>

      <div className="space-y-2 rounded-xl border border-slate-200 p-3.5">
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={conDiagnostico}
            onChange={(e) => setConDiagnostico(e.target.checked)}
            className="size-5 shrink-0 accent-marca-600"
          />
          <span className="text-sm font-medium text-slate-800">Incluir el diagnóstico</span>
        </label>
        <p className="text-xs text-slate-500">
          Por privacidad, déjalo fuera salvo que el certificado lo necesite.
        </p>
        {conDiagnostico && (
          <input
            value={diagnostico}
            onChange={(e) => setDiagnostico(e.target.value)}
            maxLength={300}
            aria-label="Diagnóstico"
            className={clasesInput}
          />
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="block text-sm font-medium text-slate-700">Fecha</span>
          <input
            type="date"
            value={fecha}
            onChange={(e) => {
              const f = e.target.value || hoy;
              setFecha(f);
              if (plantilla !== "libre" && texto === armar(plantilla, fecha)) setTexto(armar(plantilla, f));
            }}
            className={clasesInput}
          />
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

      {texto.trim() ? (
        <AccionesPdf
          url={url}
          nombreArchivo={archivo}
          alUsar={() => {
            // Queda en el historial del paciente («Recetas y órdenes»).
            void registrarDocumento(pacienteId, documento);
          }}
        />
      ) : (
        <p className="text-sm text-slate-500">Escribe el texto del certificado para generarlo.</p>
      )}
    </div>
  );
}
