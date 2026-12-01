"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoTexto, clasesBotonSecundario } from "@/components/ui";
import { estadoInicial } from "@/lib/formularios";
import { invitarSecretaria, renombrarConsulta } from "./actions";

export function FormularioNombreConsulta({ nombre }: { nombre: string }) {
  const [estado, enviar] = useActionState(renombrarConsulta, estadoInicial);
  return (
    <form action={enviar} className="space-y-3">
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <CampoTexto
        label="Nombre de la consulta"
        name="nombre"
        required
        defaultValue={estado.valores?.nombre ?? nombre}
        error={estado.errores?.nombre}
        ayuda="Aparece arriba en la app y, más adelante, en las recetas y correos."
      />
      <div className="flex items-center justify-end gap-3">
        {estado.ok && (
          <span role="status" className="text-sm font-medium text-emerald-700">
            {estado.ok}
          </span>
        )}
        <BotonEnviar>Guardar</BotonEnviar>
      </div>
    </form>
  );
}

export function FormularioInvitacion({ urlRegistro }: { urlRegistro: string }) {
  const [estado, enviar] = useActionState(invitarSecretaria, estadoInicial);
  const formulario = useRef<HTMLFormElement>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (estado.ok) formulario.current?.reset();
  }, [estado]);

  const mensaje = estado.ok
    ? `Hola, te invité a mi agenda en Agenda Med. Crea tu cuenta en ${urlRegistro}, elige «Me invitaron» y usa este correo: ${estado.ok}`
    : "";

  return (
    <div className="space-y-4">
      <form ref={formulario} action={enviar} className="space-y-3" noValidate>
        {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
        <CampoTexto
          label="Correo de tu secretaria"
          name="email"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          autoComplete="off"
          required
          defaultValue={estado.ok ? "" : estado.valores?.email}
          error={estado.errores?.email}
        />
        <div className="flex justify-end">
          <BotonEnviar enviando="Invitando…">Invitar</BotonEnviar>
        </div>
      </form>

      {estado.ok && (
        <Aviso tipo="ok">
          <p className="font-semibold">Invitación creada para {estado.ok}</p>
          <p className="mt-1">Envíale este mensaje (por WhatsApp o correo) para que cree su cuenta:</p>
          <p className="mt-2 rounded-lg bg-white/70 p-2.5 text-slate-700">{mensaje}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${clasesBotonSecundario} py-2 text-sm`}
            >
              Enviar por WhatsApp
            </a>
            <button
              type="button"
              className={`${clasesBotonSecundario} py-2 text-sm`}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(mensaje);
                  setCopiado(true);
                } catch {
                  setCopiado(false);
                }
              }}
            >
              {copiado ? "¡Copiado!" : "Copiar mensaje"}
            </button>
          </div>
        </Aviso>
      )}
    </div>
  );
}
