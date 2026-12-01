"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { PESTANA } from "@/components/transicion";

type Item = { href: string; texto: string; icono: ReactNode; activo: (ruta: string) => boolean };

const ITEMS: Item[] = [
  {
    href: "/portal",
    texto: "Buscar médico",
    activo: (ruta) => ruta === "/portal" || ruta.startsWith("/portal/medicos"),
    icono: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-[22px]" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    href: "/portal/horas",
    texto: "Mis horas",
    activo: (ruta) => ruta.startsWith("/portal/horas"),
    icono: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-[22px]" aria-hidden="true">
        <rect x="3" y="4.5" width="18" height="17" rx="2.5" />
        <path d="M8 2.5v4M16 2.5v4M3 10h18" strokeLinecap="round" />
        <path d="m9 15.5 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

/** Pestañas inferiores del portal (celular). */
export function NavegacionPacienteInferior() {
  const ruta = usePathname();
  return (
    <nav
      aria-label="Principal"
      style={{ viewTransitionName: "pestanas" }}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-superficie/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {ITEMS.map((item) => {
          const activo = item.activo(ruta);
          return (
            <li key={item.href} className="flex-1">
              <Link
                transitionTypes={PESTANA}
                href={item.href}
                aria-current={activo ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium transition active:scale-95 ${
                  activo ? "text-marca-700" : "text-slate-500"
                }`}
              >
                <span
                  className={`rounded-full px-4 py-0.5 transition-colors duration-300 ${
                    activo ? "bg-marca-50" : "bg-transparent"
                  }`}
                >
                  {item.icono}
                </span>
                {item.texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Enlaces de la barra superior (computador / tablet). */
export function NavegacionPacienteSuperior() {
  const ruta = usePathname();
  return (
    <nav aria-label="Principal" className="hidden md:block">
      <ul className="flex gap-1">
        {ITEMS.map((item) => {
          const activo = item.activo(ruta);
          return (
            <li key={item.href}>
              <Link
                transitionTypes={PESTANA}
                href={item.href}
                aria-current={activo ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  activo ? "bg-marca-50 text-marca-700" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {item.texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
