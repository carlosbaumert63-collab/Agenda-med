import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { AvisoPrueba } from "@/components/aviso-prueba";
import { obtenerSesion } from "@/lib/sesion";
import { contarSolicitudesPendientes } from "@/lib/solicitudes";
import { NavegacionInferior, NavegacionLateral, NavegacionSuperior } from "./navegacion";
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

/** Contenido de la barra lateral (computador). */
async function ContenidoLateral() {
  const [sesion, pendientes] = await Promise.all([obtenerSesion(), contarSolicitudesPendientes()]);
  return (
    <>
      <div className="px-3">
        <p className="line-clamp-2 text-[15px] font-semibold leading-snug text-slate-900">{sesion.consulta.nombre}</p>
      </div>
      <div className="mt-5 flex-1 overflow-y-auto">
        <NavegacionLateral esMedico={sesion.esMedico} pendientes={pendientes} />
      </div>
      <div className="mt-3 border-t border-slate-200 pt-3">
      <Link transitionTypes={PESTANA}
        href="/ajustes"
        className="flex items-center gap-3 rounded-xl px-3 py-2 transition hover:bg-slate-100"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-marca-50 text-sm font-semibold text-marca-700 ring-1 ring-marca-200">
          {iniciales(sesion.nombre)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900">{sesion.nombre}</span>
          <span className="block text-xs text-slate-500">{sesion.esMedico ? "Médico" : "Secretaria"} · Ajustes</span>
        </span>
      </Link>
      </div>
    </>
  );
}

async function Pestañas() {
  const [sesion, pendientes] = await Promise.all([obtenerSesion(), contarSolicitudesPendientes()]);
  return <NavegacionInferior esMedico={sesion.esMedico} pendientes={pendientes} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col xl:pl-64">
      {/* Celular, tablet y computadores con pantalla chica o zoom: encabezado arriba. */}
      <header
        style={{ viewTransitionName: "encabezado" }}
        className="sticky top-0 z-20 border-b border-slate-200 bg-superficie/95 pt-[env(safe-area-inset-top)] backdrop-blur xl:hidden">
        <AvisoPrueba />
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2 md:max-w-6xl md:px-6">
          <Logo className="size-8 shrink-0 sm:size-9" />
          <Suspense fallback={<div className="flex-1" />}>
            <Encabezado />
          </Suspense>
        </div>
      </header>

      {/* Computador con pantalla amplia: barra lateral fija. */}
      <aside
        style={{ viewTransitionName: "barra-lateral" }}
        className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-superficie px-3 pb-4 pt-5 xl:flex"
      >
        <div className="mb-5 flex items-center gap-2.5 px-3">
          <Logo className="size-9 shrink-0" />
          <div>
            <p className="font-bold tracking-tight text-slate-900">Agenda Med</p>
            <p className="text-[11px] font-semibold text-amber-700">Versión de prueba</p>
          </div>
        </div>
        <Suspense fallback={<div className="flex-1" />}>
          <ContenidoLateral />
        </Suspense>
      </aside>

      {/* @container: cada pantalla se acomoda al ancho real del contenido (no al de la ventana),
          así se ve en columnas también con zoom o en notebooks de pantalla chica. */}
      <main className="@container mx-auto w-full max-w-3xl flex-1 px-4 pb-24 pt-3 sm:pt-4 md:max-w-6xl md:px-6 md:pb-10 xl:px-8 xl:pb-12 xl:pt-8">
        {children}
      </main>
      <Suspense>
        <Pestañas />
      </Suspense>
    </div>
  );
}
