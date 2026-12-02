"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { PESTANA } from "@/components/transicion";

type Item = { href: string; texto: string; icono: ReactNode; contador?: number; soloAncho?: boolean };

const iconoPacientes = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-[22px]" aria-hidden="true">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" strokeLinecap="round" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" />
  </svg>
);

const iconoAgenda = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-[22px]" aria-hidden="true">
    <rect x="3" y="4.5" width="18" height="17" rx="2.5" />
    <path d="M8 2.5v4M16 2.5v4M3 10h18" strokeLinecap="round" />
    <path d="M8 14h2M14 14h2M8 17.5h2" strokeLinecap="round" />
  </svg>
);

const iconoControles = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-[22px]" aria-hidden="true">
    <rect x="5" y="3.5" width="14" height="18" rx="2.5" />
    <path d="M9 3.5V2.5h6v1" strokeLinejoin="round" />
    <path d="m9 12.5 2 2 4-4.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const iconoEquipo = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-[22px]" aria-hidden="true">
    <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
    <path
      d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
      strokeLinejoin="round"
    />
  </svg>
);

const iconoSolicitudes = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-[22px]" aria-hidden="true">
    <path d="M3 13.5h5l1.5 2.5h5l1.5-2.5h5" strokeLinejoin="round" />
    <path d="M5.5 5.5h13l2.5 8v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5l2.5-8Z" strokeLinejoin="round" />
  </svg>
);

const iconoEstadisticas = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-[22px]" aria-hidden="true">
    <path d="M4 20.5h16" strokeLinecap="round" />
    <path d="M7 17V11M12 17V6M17 17v-4" strokeLinecap="round" strokeWidth="2.6" />
  </svg>
);

function items(esMedico: boolean, pendientes: number): Item[] {
  return [
    { href: "/agenda", texto: "Agenda", icono: iconoAgenda },
    { href: "/pacientes", texto: "Pacientes", icono: iconoPacientes },
    { href: "/controles", texto: "Controles", icono: iconoControles },
    { href: "/solicitudes", texto: "Solicitudes", icono: iconoSolicitudes, contador: pendientes },
    ...(esMedico
      ? [
          { href: "/estadisticas", texto: "Estadísticas", icono: iconoEstadisticas, soloAncho: true },
          { href: "/consulta", texto: "Consulta", icono: iconoEquipo },
        ]
      : []),
  ];
}

function Contador({ n, className }: { n?: number; className: string }) {
  if (!n) return null;
  return (
    <span className={`rounded-full bg-red-600 text-center text-[11px] font-bold leading-[18px] text-white ${className}`}>
      {n > 9 ? "9+" : n}
      <span className="sr-only"> por responder</span>
    </span>
  );
}

function useActivo() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

/** Pestañas inferiores (celular). */
export function NavegacionInferior({ esMedico, pendientes = 0 }: { esMedico: boolean; pendientes?: number }) {
  const activo = useActivo();
  return (
    <nav
      aria-label="Principal"
      style={{ viewTransitionName: "pestanas" }}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-superficie/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {items(esMedico, pendientes).filter((item) => !item.soloAncho).map((item) => (
          <li key={item.href} className="flex-1">
            <Link transitionTypes={PESTANA}
              href={item.href}
              aria-current={activo(item.href) ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium transition active:scale-95 ${
                activo(item.href) ? "text-marca-700" : "text-slate-500"
              }`}
            >
              <span
                className={`relative rounded-full px-4 py-0.5 transition-colors duration-300 ${
                  activo(item.href) ? "bg-marca-50" : "bg-transparent"
                }`}
              >
                {item.icono}
                <Contador n={item.contador} className="absolute -top-1 right-1.5 h-[18px] min-w-[18px] px-1" />
              </span>
              {item.texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Barra lateral (computador): pestañas con ícono, una bajo otra. */
export function NavegacionLateral({ esMedico, pendientes = 0 }: { esMedico: boolean; pendientes?: number }) {
  const activo = useActivo();
  return (
    <nav aria-label="Principal">
      <ul className="space-y-0.5">
        {items(esMedico, pendientes).map((item) => (
          <li key={item.href}>
            <Link transitionTypes={PESTANA}
              href={item.href}
              aria-current={activo(item.href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[15px] font-semibold transition-colors ${
                activo(item.href)
                  ? "bg-marca-50 text-marca-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span className={activo(item.href) ? "text-marca-600" : "text-slate-400"}>{item.icono}</span>
              <span className="flex-1">{item.texto}</span>
              <Contador n={item.contador} className="h-[18px] min-w-[18px] px-1.5" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Enlaces de la barra superior (tablet). */
export function NavegacionSuperior({ esMedico, pendientes = 0 }: { esMedico: boolean; pendientes?: number }) {
  const activo = useActivo();
  return (
    <nav aria-label="Principal" className="hidden md:block">
      <ul className="flex gap-1">
        {items(esMedico, pendientes).map((item) => (
          <li key={item.href} className={item.soloAncho ? "hidden lg:block" : undefined}>
            <Link transitionTypes={PESTANA}
              href={item.href}
              aria-current={activo(item.href) ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                activo(item.href) ? "bg-marca-50 text-marca-700" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item.texto}
              <Contador n={item.contador} className="ml-1.5 inline-block h-[18px] min-w-[18px] px-1 align-[1px]" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
