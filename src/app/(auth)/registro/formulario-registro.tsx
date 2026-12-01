"use client";

import { useActionState, useState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoTexto } from "@/components/ui";
import { estadoInicial } from "@/lib/formularios";
import { registrarse } from "../actions";

type Modo = "medico" | "invitacion";

export function FormularioRegistro() {
  const [estado, accion] = useActionState(registrarse, estadoInicial);
  const [modo, setModo] = useState<Modo>(
    estado.valores?.modo === "invitacion" ? "invitacion" : "medico",
  );

  if (estado.ok) {
    return <Aviso tipo="ok">{estado.ok}</Aviso>;
  }

  return (
    <form action={accion} className="space-y-4" noValidate>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-700">¿Cómo usarás la agenda?</legend>
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          {(
            [
              ["medico", "Soy médico"],
              ["invitacion", "Me invitaron"],
            ] as const
          ).map(([valor, texto]) => (
            <label
              key={valor}
              className={`cursor-pointer rounded-lg px-3 py-2.5 text-center text-sm font-semibold transition has-focus-visible:ring-2 has-focus-visible:ring-marca-500 ${
                modo === valor ? "bg-superficie text-marca-700 shadow-sm" : "text-slate-600"
              }`}
            >
              <input
                type="radio"
                name="modo"
                value={valor}
                checked={modo === valor}
                onChange={() => setModo(valor)}
                className="sr-only"
              />
              {texto}
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-slate-500">
          {modo === "medico"
            ? "Se crea tu consulta y quedas como médico. Después puedes invitar a tu secretaria."
            : "Para secretarias: usa el mismo correo con el que el médico te invitó."}
        </p>
      </fieldset>

      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}

      <CampoTexto
        label="Nombre completo"
        name="nombre_completo"
        autoComplete="name"
        required
        placeholder={modo === "medico" ? "Ej: Dra. Carolina Muñoz" : "Ej: María González"}
        defaultValue={estado.valores?.nombre_completo}
        error={estado.errores?.nombre_completo}
      />
      {modo === "medico" && (
        <CampoTexto
          label="Nombre de la consulta"
          name="nombre_consulta"
          required
          placeholder="Ej: Reumatología Dra. Muñoz"
          defaultValue={estado.valores?.nombre_consulta}
          error={estado.errores?.nombre_consulta}
        />
      )}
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
        autoComplete="new-password"
        required
        minLength={8}
        ayuda="Mínimo 8 caracteres."
        error={estado.errores?.password}
      />
      <BotonEnviar enviando="Creando cuenta…" className="w-full rounded-xl bg-marca-600 px-4 py-3 text-base font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.97] disabled:opacity-60">
        Crear cuenta
      </BotonEnviar>
    </form>
  );
}
