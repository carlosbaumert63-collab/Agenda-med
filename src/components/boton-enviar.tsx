"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { clasesBoton } from "./ui";

export function BotonEnviar({
  children,
  enviando = "Guardando…",
  className = clasesBoton,
}: {
  children: ReactNode;
  enviando?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className} aria-busy={pending}>
      {pending ? enviando : children}
    </button>
  );
}
