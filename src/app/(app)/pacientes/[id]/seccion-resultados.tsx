import Link from "next/link";
import { MiniGrafico } from "@/components/grafico-evolucion";
import { ADELANTE } from "@/components/transicion";
import { Tarjeta, clasesBotonSecundario } from "@/components/ui";
import { agruparResultados, formatearValor } from "@/lib/examenes";
import { formatearFecha } from "@/lib/fechas";
import { createClient } from "@/lib/supabase/server";

/** Últimos resultados de exámenes con su tendencia (solo médico). */
export async function SeccionResultados({ pacienteId }: { pacienteId: string }) {
  const supabase = await createClient();
  const { data: filas } = await supabase
    .from("resultados_examenes")
    .select("id, fecha, examen, valor, unidad")
    .eq("paciente_id", pacienteId);
  const grupos = agruparResultados(filas ?? []).slice(0, 6);

  return (
    <Tarjeta
      titulo="Resultados de exámenes"
      accion={
        <Link
          transitionTypes={ADELANTE}
          href={`/pacientes/${pacienteId}/resultados/nuevo`}
          className={`${clasesBotonSecundario} px-3 py-1.5 text-sm`}
        >
          + Registrar
        </Link>
      }
    >
      {grupos.length ? (
        <>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 @4xl:grid-cols-1">
            {grupos.map((g) => {
              const diferencia = g.anterior ? Number(g.ultimo.valor) - Number(g.anterior.valor) : null;
              return (
                <li key={g.clave}>
                  <Link
                    transitionTypes={ADELANTE}
                    href={`/pacientes/${pacienteId}/resultados?examen=${encodeURIComponent(g.clave)}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 hover:border-marca-200"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-slate-600">{g.examen}</span>
                      <span className="block font-semibold tabular-nums text-slate-900">
                        {formatearValor(Number(g.ultimo.valor))}
                        {g.unidad && <span className="ml-1 text-xs font-normal text-slate-500">{g.unidad}</span>}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {formatearFecha(g.ultimo.fecha)}
                        {diferencia !== null &&
                          ` · ${diferencia > 0 ? "▲" : diferencia < 0 ? "▼" : "="} ${formatearValor(Math.abs(diferencia))}`}
                      </span>
                    </span>
                    <MiniGrafico puntos={g.puntos.map((x) => ({ fecha: x.fecha, valor: Number(x.valor) }))} />
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            transitionTypes={ADELANTE}
            href={`/pacientes/${pacienteId}/resultados`}
            className="mt-3 inline-block text-sm font-semibold text-marca-700 underline-offset-2 hover:underline"
          >
            Ver gráficos y todos los valores ›
          </Link>
        </>
      ) : (
        <p className="text-sm text-slate-500">
          Registra hemograma, VHS, PCR, función hepática y otros valores para ver su evolución en un gráfico.
        </p>
      )}
    </Tarjeta>
  );
}
