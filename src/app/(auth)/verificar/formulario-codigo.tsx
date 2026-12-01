"use client";

import { useActionState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoTexto } from "@/components/ui";
import { estadoInicial } from "@/lib/formularios";
import { verificarCodigo } from "../actions";

export function FormularioCodigo() {
  const [estado, accion] = useActionState(verificarCodigo, estadoInicial);
  return (
    <form action={accion} className="space-y-4" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <CampoTexto
        label="Código de 6 dígitos"
        name="codigo"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        placeholder="123456"
        autoFocus
        required
        error={estado.errores?.codigo}
        className="block w-full rounded-xl border border-slate-300 bg-superficie px-3 py-2.5 text-center font-mono text-2xl tracking-[0.4em] text-slate-900 shadow-sm outline-none focus:border-marca-500 focus:ring-4 focus:ring-marca-100"
      />
      <BotonEnviar
        enviando="Verificando…"
        className="w-full rounded-xl bg-marca-600 px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.97] disabled:opacity-60"
      >
        Verificar
      </BotonEnviar>
    </form>
  );
}
