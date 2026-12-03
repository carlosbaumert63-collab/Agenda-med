"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoTexto } from "@/components/ui";
import { estadoInicial } from "@/lib/formularios";
import { registrarse } from "../actions";

type Modo = "paciente" | "medico" | "invitacion";

const MODOS: { valor: Modo; texto: string; ayuda: string }[] = [
  {
    valor: "paciente",
    texto: "Soy paciente",
    ayuda: "Busca a tu médico por nombre o especialidad y pídele hora.",
  },
  {
    valor: "medico",
    texto: "Soy médico",
    ayuda: "Se crea tu consulta y quedas como médico. Después puedes invitar a tu secretaria.",
  },
  {
    valor: "invitacion",
    texto: "Me invitaron",
    ayuda: "Para secretarias: usa el mismo correo con el que el médico te invitó.",
  },
];

function esModo(v: unknown): v is Modo {
  return v === "paciente" || v === "medico" || v === "invitacion";
}

export function FormularioRegistro() {
  const [estado, accion] = useActionState(registrarse, estadoInicial);
  const parametro = useSearchParams().get("modo");
  const previo = estado.valores?.modo;
  const [modo, setModo] = useState<Modo>(esModo(previo) ? previo : esModo(parametro) ? parametro : "medico");
  const v = estado.valores;
  const e = estado.errores ?? {};

  if (estado.ok) {
    return <Aviso tipo="ok">{estado.ok}</Aviso>;
  }

  return (
    <form action={accion} className="space-y-4" noValidate>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-700">¿Cómo usarás Agenda Med?</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
          {MODOS.map((m) => (
            <label
              key={m.valor}
              className={`cursor-pointer rounded-lg px-1.5 py-2.5 text-center text-sm font-semibold transition has-focus-visible:ring-2 has-focus-visible:ring-marca-500 ${
                modo === m.valor ? "bg-superficie text-marca-700 shadow-sm" : "text-slate-600"
              }`}
            >
              <input
                type="radio"
                name="modo"
                value={m.valor}
                checked={modo === m.valor}
                onChange={() => setModo(m.valor)}
                className="sr-only"
              />
              {m.texto}
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-slate-500">{MODOS.find((m) => m.valor === modo)?.ayuda}</p>
      </fieldset>

      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}

      {modo === "paciente" ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <CampoTexto
              label="Nombres"
              name="nombres"
              autoComplete="given-name"
              required
              defaultValue={v?.nombres}
              error={e.nombres}
            />
            <CampoTexto
              label="Apellidos"
              name="apellidos"
              autoComplete="family-name"
              required
              defaultValue={v?.apellidos}
              error={e.apellidos}
            />
          </div>
          <CampoTexto
            label="RUT"
            name="rut"
            required
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="12.345.678-5"
            defaultValue={v?.rut}
            error={e.rut}
          />
          <CampoTexto
            label="Teléfono"
            name="telefono"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+56 9 1234 5678"
            defaultValue={v?.telefono}
            error={e.telefono}
            ayuda="Para que la consulta pueda contactarte."
          />
        </>
      ) : (
        <>
          <CampoTexto
            label="Nombre completo"
            name="nombre_completo"
            autoComplete="name"
            required
            placeholder={modo === "medico" ? "Ej: Dra. Carolina Muñoz" : "Ej: María González"}
            defaultValue={v?.nombre_completo}
            error={e.nombre_completo}
          />
          {modo === "medico" && (
            <CampoTexto
              label="Nombre de la consulta"
              name="nombre_consulta"
              required
              placeholder="Ej: Reumatología Dra. Muñoz"
              defaultValue={v?.nombre_consulta}
              error={e.nombre_consulta}
            />
          )}
        </>
      )}
      <CampoTexto
        label="Correo electrónico"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        required
        defaultValue={v?.email}
        error={e.email}
      />
      <CampoTexto
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        ayuda="Mínimo 8 caracteres."
        error={e.password}
      />
      <div className="space-y-1.5">
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3">
          <input
            type="checkbox"
            name="acepta_terminos"
            defaultChecked={v?.acepta_terminos === "on"}
            aria-invalid={e.acepta_terminos ? true : undefined}
            aria-describedby={e.acepta_terminos ? "error-terminos" : undefined}
            className="mt-0.5 size-5 shrink-0 accent-marca-600"
          />
          <span className="text-sm text-slate-700">
            Acepto los{" "}
            <a href="/terminos" target="_blank" rel="noopener" className="font-semibold text-marca-700 underline underline-offset-2">
              Términos de uso
            </a>{" "}
            y la{" "}
            <a href="/privacidad" target="_blank" rel="noopener" className="font-semibold text-marca-700 underline underline-offset-2">
              Política de privacidad
            </a>
            {modo === "paciente"
              ? ", y autorizo el uso de los datos de salud que ingrese (como el motivo de consulta) para pedir y gestionar mis horas."
              : "."}
          </span>
        </label>
        {e.acepta_terminos && (
          <p id="error-terminos" className="text-sm text-red-600">
            {e.acepta_terminos}
          </p>
        )}
      </div>
      <BotonEnviar enviando="Creando cuenta…" className="w-full rounded-xl bg-marca-600 px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.97] disabled:opacity-60">
        Crear cuenta
      </BotonEnviar>
    </form>
  );
}
