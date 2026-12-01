import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { AvisoPrueba } from "@/components/aviso-prueba";
import { obtenerSesion } from "@/lib/sesion";
import { contarSolicitudesPendientes } from "@/lib/solicitudes";
import { NavegacionInferior, NavegacionSuperior } from "./navegacion";
import { PESTANA } from "@/components/transicion";

function iniciales(nombre: string) {
  const partes = nombre
    .replace(/^(dra?|sra?|srta)\.?\s+/i, "")
    .trim()
    .split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes[1]?.[0] ?? "")).toUpperCase() || "?";
}

async function Encabezado() {
  const [sesion, pendientes] = await Promise.all([obtenerSesion(), contarSolicitudesPendientes()]);
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">{sesion.consulta.nombre}</p>
        <p className="truncate text-xs text-slate-500">
          {sesion.nombre} · {sesion.esMedico ? "Médico" : "Secretaria"}
        </p>
      </div>
      <NavegacionSuperior esMedico={sesion.esMedico} pendientes={pendientes} />
      <Link transitionTypes={PESTANA}
        href="/ajustes"
        aria-label="Ajustes"
        title="Ajustes"
        className="flex size-8 shrink-0 sm:size-9 items-center justify-center rounded-full bg-marca-50 text-sm font-semibold text-marca-700 ring-1 ring-marca-200 hover:bg-marca-100"
      >
        {iniciales(sesion.nombre)}
      </Link>
    </>
  );
}

async function Pestañas() {
  const [sesion, pendientes] = await Promise.all([obtenerSesion(), contarSolicitudesPendientes()]);
  return <NavegacionInferior esMedico={sesion.esMedico} pendientes={pendientes} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header
        style={{ viewTransitionName: "encabezado" }}
        className="sticky top-0 z-20 border-b border-slate-200 bg-superficie/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <AvisoPrueba />
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2">
          <Logo className="size-8 shrink-0 sm:size-9" />
          <Suspense fallback={<div className="flex-1" />}>
            <Encabezado />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-24 pt-3 sm:pt-4 md:pb-10">{children}</main>
      <Suspense>
        <Pestañas />
      </Suspense>
    </div>
  );
}
