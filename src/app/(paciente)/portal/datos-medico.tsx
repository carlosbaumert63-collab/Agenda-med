import { formatearPesos } from "@/lib/portal";

export type Medico = {
  consulta_id: string;
  medico_nombre: string;
  especialidad: string;
  consulta_nombre: string;
  direccion: string | null;
  comuna: string | null;
  previsiones: string[];
  valor_consulta: number | null;
};

export function DatosMedico({ m }: { m: Medico }) {
  const lugar = [m.direccion, m.comuna].filter(Boolean).join(", ");
  return (
    <>
      <span className="block text-lg font-semibold leading-snug text-slate-900">{m.medico_nombre}</span>
      <span className="block font-medium text-marca-700">{m.especialidad}</span>
      <span className="mt-1 block text-sm text-slate-600">{m.consulta_nombre}</span>
      {lugar && <span className="block text-sm text-slate-500">{lugar}</span>}
      <span className="mt-2 flex flex-wrap items-center gap-1.5">
        {m.previsiones.map((p) => (
          <span key={p} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            {p}
          </span>
        ))}
        {m.valor_consulta != null && (
          <span className="rounded-full bg-marca-50 px-2 py-0.5 text-xs font-semibold text-marca-700">
            Consulta {formatearPesos(m.valor_consulta)}
          </span>
        )}
      </span>
    </>
  );
}
