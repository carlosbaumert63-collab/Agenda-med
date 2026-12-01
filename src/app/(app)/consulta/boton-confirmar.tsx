"use client";

import type { ReactNode } from "react";
import { BotonEnviar } from "@/components/boton-enviar";

export function BotonConfirmar({
  accion,
  pregunta,
  children,
}: {
  accion: () => Promise<void>;
  pregunta: string;
  children: ReactNode;
}) {
  return (
    <form
      action={accion}
      onSubmit={(ev) => {
        if (!confirm(pregunta)) ev.preventDefault();
      }}
    >
      <BotonEnviar
        enviando="…"
        className="shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
      >
        {children}
      </BotonEnviar>
    </form>
  );
}
