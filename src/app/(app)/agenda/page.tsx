import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando, clasesBoton } from "@/components/ui";
import { COOKIE_VISTA, VISTAS_AGENDA, esVista, type VistaAgenda } from "@/lib/agenda";
import {
  esFecha,
  formatearMes,
  formatearRango,
  hoyEnChile,
  inicioMes,
  inicioSemana,
  sumarDias,
  sumarMeses,
} from "@/lib/fechas";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { CLASES_COLOR, COLORES_CITA, leerEtiquetas, type Etiquetas } from "@/lib/colores";
import { VistaAnio, VistaDia, VistaMes, VistaSemana, urlAgenda } from "./vistas";
import { ADELANTE, TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Agenda" };

/** Qué significa cada color (los nombres se definen en «Consulta»). */
function Leyenda({ etiquetas, esMedico }: { etiquetas: Etiquetas; esMedico: boolean }) {
  const usados = COLORES_CITA.filter((c) => etiquetas[c.clave]);
  if (!usados.length) {
    return esMedico ? (
      <p className="px-1 text-xs text-slate-500">
        Puedes darle un color a cada cita.{" "}
        <Link href="/consulta#colores" className="font-semibold text-marca-700 underline-offset-2 hover:underline">
          Ponle nombre a los colores
        </Link>
      </p>
    ) : null;
  }
  return (
    <ul aria-label="Colores de la agenda" className="flex flex-wrap gap-x-4 gap-y-1.5 px-1">
      {usados.map((c) => (
        <li key={c.clave} className="flex items-center gap-1.5 text-sm text-slate-700">
          <span className={`size-3 rounded-sm ${CLASES_COLOR[c.clave].punto}`} aria-hidden="true" />
          {etiquetas[c.clave]}
        </li>
      ))}
    </ul>
  );
}

function Flecha({ izquierda }: { izquierda?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="size-5" aria-hidden="true">
      <path d={izquierda ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Título del periodo y fechas para avanzar/retroceder según la vista. */
function periodo(vista: VistaAgenda, fecha: string) {
  switch (vista) {
    case "dia":
      return { titulo: formatearMes(fecha), anterior: sumarDias(fecha, -7), siguiente: sumarDias(fecha, 7), unidad: "semana" };
    case "semana": {
      const lunes = inicioSemana(fecha);
      return {
        titulo: formatearRango(lunes, sumarDias(lunes, 6)),
        anterior: sumarDias(lunes, -7),
        siguiente: sumarDias(lunes, 7),
        unidad: "semana",
      };
    }
    case "mes": {
      const primero = inicioMes(fecha);
      return { titulo: formatearMes(fecha), anterior: sumarMeses(primero, -1), siguiente: sumarMeses(primero, 1), unidad: "mes" };
    }
    case "anio": {
      const primero = `${fecha.slice(0, 4)}-01-01`;
      return { titulo: fecha.slice(0, 4), anterior: sumarMeses(primero, -12), siguiente: sumarMeses(primero, 12), unidad: "año" };
    }
  }
}

function esHoyEnPeriodo(vista: VistaAgenda, fecha: string, hoy: string) {
  if (vista === "dia") return fecha === hoy;
  if (vista === "semana") return inicioSemana(fecha) === inicioSemana(hoy);
  if (vista === "mes") return fecha.slice(0, 7) === hoy.slice(0, 7);
  return fecha.slice(0, 4) === hoy.slice(0, 4);
}

async function Agenda({ searchParams }: { searchParams: PageProps<"/agenda">["searchParams"] }) {
  const params = await searchParams;
  const sesion = await obtenerSesion();
  const supabase = await createClient();
  const { data: consulta } = await supabase.from("consultas").select("etiquetas_color").maybeSingle();
  const etiquetas = leerEtiquetas(consulta?.etiquetas_color);
  const hoy = hoyEnChile();
  const fecha = typeof params.dia === "string" && esFecha(params.dia) ? params.dia : hoy;
  const guardada = (await cookies()).get(COOKIE_VISTA)?.value;
  const vista: VistaAgenda = esVista(params.vista) ? params.vista : esVista(guardada) ? guardada : "dia";
  const p = periodo(vista, fecha);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Agenda</h1>
        <Link transitionTypes={ADELANTE} href={`/agenda/nueva?fecha=${fecha}`} className={`${clasesBoton} py-2.5`}>
          <span aria-hidden="true" className="text-lg leading-none">
            +
          </span>
          Nueva cita
        </Link>
      </div>

      <div className="space-y-3 sm:space-y-4 @3xl:flex @3xl:items-center @3xl:justify-between @3xl:gap-6 @3xl:space-y-0">
      <nav aria-label="Vista de la agenda" className="relative grid grid-cols-4 rounded-xl bg-slate-100 p-1 @3xl:order-last @3xl:w-96 @3xl:shrink-0">
          <span
            aria-hidden="true"
            className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/4)] rounded-lg bg-superficie shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
            style={{ transform: `translateX(${VISTAS_AGENDA.findIndex((v) => v.valor === vista) * 100}%)` }}
          />
          {VISTAS_AGENDA.map((v) => (
            <Link
              key={v.valor}
              href={urlAgenda(v.valor, fecha)}
              aria-current={vista === v.valor ? "page" : undefined}
              className={`relative rounded-lg py-2 text-center text-sm font-semibold transition-colors duration-300 ${
                vista === v.valor ? "text-marca-700" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {v.texto}
            </Link>
          ))}
        </nav>

      <div className="flex items-center justify-between gap-2 @3xl:justify-start">
        <Link
          href={urlAgenda(vista, p.anterior)}
          aria-label={`${p.unidad === "mes" ? "Mes" : p.unidad === "año" ? "Año" : "Semana"} anterior`}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 @3xl:border @3xl:border-slate-200 @3xl:bg-superficie @3xl:p-1.5"
        >
          <Flecha izquierda />
        </Link>
        <div className="flex items-center gap-2 @3xl:order-last @3xl:ml-2">
          <p className="text-sm font-semibold text-slate-800 @3xl:text-lg @3xl:font-bold @3xl:tracking-tight @3xl:text-slate-900">{p.titulo}</p>
          {!esHoyEnPeriodo(vista, fecha, hoy) && (
            <Link
              href={urlAgenda(vista, hoy)}
              className="rounded-full bg-marca-50 px-2.5 py-0.5 text-xs font-semibold text-marca-700 hover:bg-marca-100"
            >
              Hoy
            </Link>
          )}
        </div>
        <Link
          href={urlAgenda(vista, p.siguiente)}
          aria-label={`${p.unidad === "mes" ? "Mes" : p.unidad === "año" ? "Año" : "Semana"} siguiente`}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 @3xl:border @3xl:border-slate-200 @3xl:bg-superficie @3xl:p-1.5"
        >
          <Flecha />
        </Link>
      </div>
      </div>

      <Leyenda etiquetas={etiquetas} esMedico={sesion.esMedico} />

      <Suspense key={`${vista}-${fecha}`} fallback={<Cargando />}>
        {vista === "dia" && <VistaDia fecha={fecha} hoy={hoy} etiquetas={etiquetas} />}
        {vista === "semana" && <VistaSemana fecha={fecha} hoy={hoy} etiquetas={etiquetas} />}
        {vista === "mes" && <VistaMes fecha={fecha} hoy={hoy} />}
        {vista === "anio" && <VistaAnio fecha={fecha} hoy={hoy} />}
      </Suspense>
    </>
  );
}

export default function PaginaAgenda({ searchParams }: PageProps<"/agenda">) {
  return (
    <TransicionPagina>
      <div className="escalonado space-y-3 sm:space-y-4">
        <Suspense fallback={<Cargando />}>
          <Agenda searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
