import Link from "next/link";
import { clasesBotonSecundario } from "@/components/ui";
import { ATRAS } from "@/components/transicion";

export default function NoEncontrado() {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="text-5xl font-bold text-marca-200">404</p>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">No encontramos esta página</h1>
        <p className="text-slate-600">Puede que no exista o que no tengas permiso para verla.</p>
      </div>
      <Link transitionTypes={ATRAS} href="/pacientes" className={clasesBotonSecundario}>
        Volver a pacientes
      </Link>
    </div>
  );
}
