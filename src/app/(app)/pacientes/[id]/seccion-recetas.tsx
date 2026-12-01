import Link from "next/link";
import { ADELANTE } from "@/components/transicion";
import { Tarjeta, clasesBotonSecundario } from "@/components/ui";
import { formatearFecha, hoyEnChile } from "@/lib/fechas";
import { leerItems } from "@/lib/medicamentos";
import { createClient } from "@/lib/supabase/server";

/** Recetas del paciente (solo médico). */
export async function SeccionRecetas({ pacienteId }: { pacienteId: string }) {
  const supabase = await createClient();
  const { data: recetas } = await supabase
    .from("recetas")
    .select("id, fecha, medicamentos, cronica, vence_el, anulada_at")
    .eq("paciente_id", pacienteId)
    .order("fecha", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(10);
  const hoy = hoyEnChile();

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
            <span className="sm:hidden">+ Orden</span>
            <span className="hidden sm:inline">Orden de exámenes</span>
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
      {recetas?.length ? (
        <ul className="-mx-1 divide-y divide-slate-100">
          {recetas.map((r) => {
            const items = leerItems(r.medicamentos);
            const vencida = r.cronica && r.vence_el && r.vence_el < hoy;
            return (
              <li key={r.id}>
                <Link
                  transitionTypes={ADELANTE}
                  href={`/recetas/${r.id}`}
                  className="flex items-center gap-3 rounded-lg px-1 py-2.5 hover:bg-slate-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm font-semibold ${r.anulada_at ? "text-slate-400 line-through" : "text-slate-900"}`}>
                      {formatearFecha(r.fecha)}
                    </span>
                    <span className="block truncate text-sm text-slate-500">
                      {items.map((i) => i.medicamento).join(" · ")}
                    </span>
                  </span>
                  {r.anulada_at ? (
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Anulada</span>
                  ) : r.cronica && r.vence_el ? (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                        vencida ? "bg-red-50 text-red-700" : "bg-marca-50 text-marca-700"
                      }`}
                    >
                      {vencida ? "Vencida" : `Hasta ${formatearFecha(r.vence_el)}`}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">Aún no tiene recetas.</p>
      )}
    </Tarjeta>
  );
}
