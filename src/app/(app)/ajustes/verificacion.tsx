"use client";

import { useActionState, useState, useTransition } from "react";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoTexto, clasesBoton } from "@/components/ui";
import { estadoInicial } from "@/lib/formularios";
import { confirmarVerificacion, desactivarVerificacion, iniciarVerificacion } from "./actions";

type Inscripcion = { factorId: string; qr: string; clave: string };

function Confirmar({ inscripcion }: { inscripcion: Inscripcion }) {
  const [estado, enviar] = useActionState(confirmarVerificacion.bind(null, inscripcion.factorId), estadoInicial);
  const [copiada, setCopiada] = useState(false);
  if (estado.ok) return <Aviso tipo="ok">{estado.ok}</Aviso>;

  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
        <li>Instala Google Authenticator o Microsoft Authenticator en tu teléfono.</li>
        <li>En la app, agrega una cuenta y escanea este código (o escribe la clave).</li>
        <li>Escribe el código de 6 dígitos que aparece en la app.</li>
      </ol>
      <div className="flex justify-center rounded-xl bg-white p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={inscripcion.qr} alt="Código QR para la app de autenticación" className="size-44" />
      </div>
      <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
        <p className="font-semibold">Clave de respaldo (guárdala en un lugar seguro)</p>
        <p className="mt-1 break-all font-mono text-base">{inscripcion.clave}</p>
        <p className="mt-1">Si pierdes el teléfono, con esta clave configuras la app en otro.</p>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(inscripcion.clave);
              setCopiada(true);
            } catch {
              setCopiada(false);
            }
          }}
          className="mt-2 rounded-lg bg-white/70 px-3 py-1.5 text-sm font-semibold"
        >
          {copiada ? "¡Copiada!" : "Copiar clave"}
        </button>
      </div>
      <form action={enviar} className="space-y-3" noValidate>
        <CampoTexto
          label="Código de la app"
          name="codigo"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          placeholder="123456"
          required
          error={estado.errores?.codigo}
        />
        <BotonEnviar enviando="Confirmando…" className={`${clasesBoton} w-full`}>
          Confirmar y activar
        </BotonEnviar>
      </form>
    </div>
  );
}

export function VerificacionDosPasos({ activada }: { activada: boolean }) {
  const [inscripcion, setInscripcion] = useState<Inscripcion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, iniciar] = useTransition();

  if (activada) {
    return (
      <div className="space-y-3">
        <p className="flex items-start gap-2 text-sm text-slate-700">
          <span className="mt-1 size-2.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
          <span>
            <span className="font-semibold text-slate-900">Activada.</span> Al entrar te pediremos el código de tu app
            de autenticación además de la contraseña.
          </span>
        </p>
        <BotonConfirmar
          accion={desactivarVerificacion}
          pregunta="¿Desactivar la verificación en dos pasos? Tu cuenta quedará protegida solo con la contraseña."
        >
          Desactivar
        </BotonConfirmar>
      </div>
    );
  }

  if (inscripcion) return <Confirmar inscripcion={inscripcion} />;

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-700">
        Agrega un código de tu teléfono al iniciar sesión. Así, aunque alguien sepa tu contraseña, no podrá ver las
        fichas de tus pacientes.
      </p>
      {error && <Aviso tipo="error">{error}</Aviso>}
      <button
        type="button"
        disabled={cargando}
        onClick={() =>
          iniciar(async () => {
            const r = await iniciarVerificacion();
            if ("error" in r) setError(r.error);
            else setInscripcion(r);
          })
        }
        className={`${clasesBoton} w-full sm:w-auto`}
      >
        {cargando ? "Preparando…" : "Activar verificación en dos pasos"}
      </button>
    </div>
  );
}
