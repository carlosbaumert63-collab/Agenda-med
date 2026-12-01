import Link from "next/link";
import { Logo } from "@/components/logo";
import { clasesBotonSecundario } from "@/components/ui";

export default function NoEncontrado() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo className="size-14" />
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">No encontramos esta página</h1>
        <p className="text-slate-600">Revisa la dirección o vuelve al inicio.</p>
      </div>
      <Link href="/pacientes" className={clasesBotonSecundario}>
        Ir al inicio
      </Link>
    </main>
  );
}
