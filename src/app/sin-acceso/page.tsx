import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { clasesBotonSecundario } from "@/components/ui";
import { cerrarSesion } from "../(auth)/actions";

export const metadata: Metadata = { title: "Sin acceso" };

export default function SinAcceso() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo className="size-14" />
      <div className="max-w-sm space-y-2">
        <h1 className="text-xl font-semibold text-slate-900">Tu cuenta no tiene acceso a una consulta</h1>
        <p className="text-slate-600">
          Es posible que el médico haya quitado tu acceso. Si crees que es un error, pídele que te invite de
          nuevo desde la sección «Consulta».
        </p>
      </div>
      <form action={cerrarSesion}>
        <button type="submit" className={clasesBotonSecundario}>
          Cerrar sesión
        </button>
      </form>
    </main>
  );
}
