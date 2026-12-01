import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { obtenerSesion } from "@/lib/sesion";
import { cerrarSesion } from "../(auth)/actions";
import { NavegacionInferior, NavegacionSuperior } from "./navegacion";

async function Encabezado() {
  const sesion = await obtenerSesion();
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">{sesion.consulta.nombre}</p>
        <p className="truncate text-xs text-slate-500">
          {sesion.nombre} · {sesion.esMedico ? "Médico" : "Secretaria"}
        </p>
      </div>
      <NavegacionSuperior esMedico={sesion.esMedico} />
    </>
  );
}

async function Pestañas() {
  const sesion = await obtenerSesion();
  return <NavegacionInferior esMedico={sesion.esMedico} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2.5">
          <Logo className="size-9 shrink-0" />
          <Suspense fallback={<div className="flex-1" />}>
            <Encabezado />
          </Suspense>
          <form action={cerrarSesion}>
            <button
              type="submit"
              className="rounded-lg px-2.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Salir
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-4 md:pb-10">{children}</main>
      <Suspense>
        <Pestañas />
      </Suspense>
    </div>
  );
}
