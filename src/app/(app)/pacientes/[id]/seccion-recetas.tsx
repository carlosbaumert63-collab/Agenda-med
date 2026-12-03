import Link from "next/link";
import { ADELANTE } from "@/components/transicion";
import { Tarjeta, clasesBotonSecundario } from "@/components/ui";
import { NOMBRE_DOCUMENTO, leerDocumento, resumenDocumento, urlDocumento } from "@/lib/documentos";
import { formatearFecha, hoyEnChile } from "@/lib/fechas";
import { leerItems } from "@/lib/medicamentos";
import { createClient } from "@/lib/supabase/server";

type Fila = {
  clave: string;
  fecha: string;
  creado: string;
  tipo: string;
  resumen: string;
  href: string;
  externo: boolean;
  anulada?: boolean;
  etiqueta?: { texto: string; clases: string };
};

const COLOR_TIPO: Record<string, string> = {
  Receta: "bg-marca-50 text-marca-700",
  [NOMBRE_DOCUMENTO.orden_examenes]: "bg-amber-50 text-amber-800",
  [NOMBRE_DOCUMENTO.certificado]: "bg-sky-50 text-sky-700",
};

/** Recetas, órdenes de exámenes y certificados emitidos al paciente (solo médico). */
export async function SeccionRecetas({ pacienteId }: { pacienteId: string }) {
  const supabase = await createClient();
  const [{ data: recetas }, { data: documentos }] = await Promise.all([
    supabase
      .from("recetas")
      .select("id, fecha, medicamentos, cronica, vence_el, anulada_at, created_at")
      .eq("paciente_id", pacienteId)
      .order("fecha", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("documentos")
      .select("id, tipo, fecha, datos, created_at")
      .eq("paciente_id", pacienteId)
      .order("fecha", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  const hoy = hoyEnChile();

  const filas: Fila[] = [
    ...(recetas ?? []).map((r): Fila => {
      const vencida = r.cronica && r.vence_el && r.vence_el < hoy;
      return {
        clave: `r-${r.id}`,
        fecha: r.fecha,
        creado: r.created_at,
        tipo: "Receta",
        resumen: leerItems(r.medicamentos)
          .map((i) => i.medicamento)
          .join(" · "),
        href: `/recetas/${r.id}`,
        externo: false,
        anulada: Boolean(r.anulada_at),
        etiqueta: r.anulada_at
          ? { texto: "Anulada", clases: "bg-slate-100 text-slate-600" }
          : r.cronica && r.vence_el
            ? {
                texto: vencida ? "Vencida" : `Hasta ${formatearFecha(r.vence_el)}`,
                clases: vencida ? "bg-red-50 text-red-700" : "bg-marca-50 text-marca-700",
              }
            : undefined,
      };
    }),
    ...(documentos ?? []).flatMap((d): Fila[] => {
      const doc = leerDocumento(d);
      if (!doc) return [];
      return [
        {
          clave: `d-${d.id}`,
          fecha: d.fecha,
          creado: d.created_at,
          tipo: NOMBRE_DOCUMENTO[doc.tipo],
          resumen: resumenDocumento(doc),
          href: urlDocumento(pacienteId, doc),
          externo: true,
        },
      ];
    }),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado));

  return (
    <Tarjeta
      titulo="Recetas y órdenes"
      accion={
        <div className="flex shrink-0 gap-2">
          <Link
            transitionTypes={ADELANTE}
            href={`/pacientes/${pacienteId}/orden-examenes`}
            className={`${clasesBotonSecundario} whitespace-nowrap px-3 py-1.5 text-sm`}
          >
            <span aria-hidden="true">+ Orden</span>
            <span className="sr-only">Orden de exámenes</span>
          </Link>
          <Link
            transitionTypes={ADELANTE}
            href={`/pacientes/${pacienteId}/recetas/nueva`}
            className={`${clasesBotonSecundario} whitespace-nowrap px-3 py-1.5 text-sm`}
          >
            + Receta
          </Link>
        </div>
      }
    >
      {filas.length ? (
        <ul className="-mx-1 divide-y divide-slate-100">
          {filas.map((f) => {
            const contenido = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span
                      className={`text-sm font-semibold ${f.anulada ? "text-slate-400 line-through" : "text-slate-900"}`}
                    >
                      {formatearFecha(f.fecha)}
                    </span>
                    <span className={`rounded-md px-1.5 py-px text-xs font-semibold ${COLOR_TIPO[f.tipo] ?? ""}`}>
                      {f.tipo}
                    </span>
                  </span>
                  <span className="block truncate text-sm text-slate-500">{f.resumen}</span>
                </span>
                {f.etiqueta && (
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${f.etiqueta.clases}`}>
                    {f.etiqueta.texto}
                  </span>
                )}
                {f.externo && (
                  <span className="shrink-0 text-xs font-semibold text-marca-700" aria-hidden="true">
                    PDF ↗
                  </span>
                )}
              </>
            );
            const clases = "flex items-center gap-3 rounded-lg px-1 py-2.5 hover:bg-slate-50";
            return (
              <li key={f.clave}>
                {f.externo ? (
                  <a href={f.href} target="_blank" rel="noopener" className={clases}>
                    {contenido}
                    <span className="sr-only">(abre el PDF)</span>
                  </a>
                ) : (
                  <Link transitionTypes={ADELANTE} href={f.href} className={clases}>
                    {contenido}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">
          Aún no hay recetas ni órdenes. Las órdenes de exámenes y los certificados quedan aquí al ver o compartir su PDF.
        </p>
      )}
    </Tarjeta>
  );
}
