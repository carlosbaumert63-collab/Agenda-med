"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoTexto, clasesBotonSecundario } from "@/components/ui";
import { estadoInicial } from "@/lib/formularios";
import { enviarCorreoPrueba, guardarConsulta, invitarSecretaria } from "./actions";

export function FormularioDatosConsulta({
  consulta,
  emailMedico,
}: {
  consulta: {
    nombre: string;
    telefono: string | null;
    direccion: string | null;
    email_contacto: string | null;
    recordatorios_activos: boolean;
  };
  emailMedico: string;
}) {
  const [estado, enviar] = useActionState(guardarConsulta, estadoInicial);
  const v = estado.valores;
  const e = estado.errores ?? {};
  const activos = v ? v.recordatorios_activos === "on" : consulta.recordatorios_activos;
  return (
    <form action={enviar} className="space-y-4" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <CampoTexto
        label="Nombre de la consulta"
        name="nombre"
        required
        defaultValue={v?.nombre ?? consulta.nombre}
        error={e.nombre}
        ayuda="Aparece arriba en la app, como remitente de los correos y, más adelante, en las recetas."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto
          label="Teléfono de la consulta"
          name="telefono"
          type="tel"
          inputMode="tel"
          placeholder="+56 2 2345 6789"
          defaultValue={v?.telefono ?? consulta.telefono ?? ""}
          error={e.telefono}
        />
        <CampoTexto
          label="Correo para respuestas"
          name="email_contacto"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          placeholder={emailMedico}
          defaultValue={v?.email_contacto ?? consulta.email_contacto ?? ""}
          error={e.email_contacto}
        />
      </div>
      <CampoTexto
        label="Dirección"
        name="direccion"
        placeholder="Ej: Av. Apoquindo 1234, of. 501, Las Condes"
        defaultValue={v?.direccion ?? consulta.direccion ?? ""}
        error={e.direccion}
      />
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-marca-200 bg-marca-50 p-3.5">
        <input
          type="checkbox"
          name="recordatorios_activos"
          defaultChecked={activos}
          className="mt-0.5 size-5 shrink-0 accent-marca-600"
        />
        <span className="text-sm text-slate-700">
          <span className="block font-semibold text-slate-900">Enviar recordatorios automáticos</span>
          Cada mañana se envía un correo a los pacientes cuyo control se acerca (solo a quienes lo autorizaron).
        </span>
      </label>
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

export function FormularioCorreoPrueba({ emailInicial, modoPrueba }: { emailInicial: string; modoPrueba: boolean }) {
  const [estado, enviar] = useActionState(enviarCorreoPrueba, estadoInicial);
  return (
    <form action={enviar} className="space-y-3 rounded-xl bg-slate-50 p-3.5" noValidate>
      <p className="text-sm font-semibold text-slate-800">Probar el envío</p>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
      <CampoTexto
        label="Enviar un recordatorio de ejemplo a"
        name="destino"
        type="email"
        inputMode="email"
        autoCapitalize="none"
        autoComplete="email"
        required
        defaultValue={estado.valores?.destino ?? emailInicial}
        error={estado.errores?.destino}
        ayuda={
          modoPrueba
            ? "En modo prueba solo llega al correo con que creaste tu cuenta de Resend."
            : "Llega igual que el recordatorio que reciben los pacientes."
        }
      />
      <BotonEnviar enviando="Enviando…" className={`${clasesBotonSecundario} w-full sm:w-auto`}>
        Enviar correo de prueba
      </BotonEnviar>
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
          <p className="mt-2 rounded-lg bg-superficie/70 p-2.5 text-slate-700">{mensaje}</p>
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
