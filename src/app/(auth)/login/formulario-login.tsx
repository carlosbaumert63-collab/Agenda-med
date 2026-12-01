"use client";

import { useActionState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoTexto } from "@/components/ui";
import { estadoInicial } from "@/lib/formularios";
import { iniciarSesion } from "../actions";

export function FormularioLogin() {
  const [estado, accion] = useActionState(iniciarSesion, estadoInicial);

  return (
    <form action={accion} className="space-y-4" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <CampoTexto
        label="Correo electrónico"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        required
        defaultValue={estado.valores?.email}
        error={estado.errores?.email}
      />
      <CampoTexto
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={estado.errores?.password}
      />
      <BotonEnviar enviando="Entrando…" className="w-full rounded-xl bg-marca-600 px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.97] disabled:opacity-60">
        Entrar
      </BotonEnviar>
    </form>
  );
}
