import { ViewTransition, type ReactNode } from "react";

/** Tipos de transición que se pasan a <Link transitionTypes>. */
export const ADELANTE = ["nav-adelante"];
export const ATRAS = ["nav-atras"];
export const PESTANA = ["nav-pestana"];

const POR_TIPO = {
  "nav-adelante": "nav-adelante",
  "nav-atras": "nav-atras",
  "nav-pestana": "nav-pestana",
  default: "none",
};

/**
 * Envuelve el contenido de una página para animar la navegación:
 * avanzar desliza desde la derecha, volver desde la izquierda y cambiar de
 * pestaña funde. Sin tipo (recargas, cambios dentro de la misma página) no anima.
 */
export function TransicionPagina({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={POR_TIPO} exit={POR_TIPO} default="none">
      {children}
    </ViewTransition>
  );
}
