import type { ReactNode } from "react";
import { RESPONSABLE, VIGENTE_DESDE } from "@/lib/legal";

/** Encabezado común de los documentos legales. */
export function Encabezado({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="space-y-3 border-b border-slate-200 pb-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">{titulo}</h1>
      <p className="text-sm text-slate-500">Vigente desde el {VIGENTE_DESDE} · versión de prueba</p>
      {children}
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        Agenda Med está en versión de prueba. Este texto puede cambiar antes del lanzamiento; si cambia, lo avisaremos y
        pediremos tu aceptación nuevamente cuando corresponda.
      </p>
    </header>
  );
}

export function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold text-slate-900">{titulo}</h2>
      <div className="space-y-3 text-[15px] leading-relaxed text-slate-700 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">
        {children}
      </div>
    </section>
  );
}

/** Quién ofrece el servicio y cómo contactarlo (pendiente hasta el lanzamiento). */
export function DatosResponsable() {
  const r = RESPONSABLE;
  if (!r.nombre) {
    return (
      <p>
        Los datos de quien ofrece Agenda Med (nombre o razón social, RUT, domicilio y correo de contacto) se publicarán
        aquí antes del lanzamiento. Mientras tanto, puedes escribir a través de tu médico o de la consulta que te invitó.
      </p>
    );
  }
  return (
    <ul>
      <li>{r.nombre}</li>
      {r.rut && <li>RUT {r.rut}</li>}
      {r.domicilio && <li>{r.domicilio}</li>}
      {r.correo && <li>Correo: {r.correo}</li>}
    </ul>
  );
}
