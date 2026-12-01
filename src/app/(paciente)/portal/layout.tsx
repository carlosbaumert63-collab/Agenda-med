import Link from "next/link";
import { Suspense } from "react";
import { AvisoPrueba } from "@/components/aviso-prueba";
import { Logo } from "@/components/logo";
import { PESTANA } from "@/components/transicion";
import { obtenerSesionPaciente } from "@/lib/sesion-paciente";
import { NavegacionPacienteInferior, NavegacionPacienteSuperior } from "./navegacion";

async function Encabezado() {
  const sesion = await obtenerSesionPaciente();
  const iniciales = `${sesion.nombres.trim()[0] ?? ""}${sesion.apellidos.trim()[0] ?? ""}`.toUpperCase() || "?";
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">Agenda Med</p>
        <p className="truncate text-xs text-slate-500">
          {sesion.nombres} {sesion.apellidos} · Paciente
        </p>
      </div>
      <NavegacionPacienteSuperior />
      <Link
        transitionTypes={PESTANA}
        href="/portal/cuenta"
        aria-label="Mi cuenta"
        title="Mi cuenta"
        className="flex size-8 shrink-0 sm:size-9 items-center justify-center rounded-full bg-marca-50 text-sm font-semibold text-marca-700 ring-1 ring-marca-200 hover:bg-marca-100"
      >
        {iniciales}
      </Link>
    </>
  );
}

export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header
        style={{ viewTransitionName: "encabezado" }}
        className="sticky top-0 z-20 border-b border-slate-200 bg-superficie/95 pt-[env(safe-area-inset-top)] backdrop-blur"
      >
        <AvisoPrueba />
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2 lg:max-w-5xl lg:px-8">
          <Logo className="size-8 shrink-0 sm:size-9" />
          <Suspense fallback={<div className="flex-1" />}>
            <Encabezado />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-24 pt-3 sm:pt-4 md:pb-10 lg:max-w-5xl lg:px-8 lg:pt-8">{children}</main>
      <Suspense>
        <NavegacionPacienteInferior />
      </Suspense>
    </div>
  );
}
