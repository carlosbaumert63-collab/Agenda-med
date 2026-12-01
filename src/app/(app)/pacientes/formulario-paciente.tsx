"use client";

import Link from "next/link";
import { useActionState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoSelect, CampoTexto, clasesBotonSecundario } from "@/components/ui";
import { estadoInicial, type EstadoFormulario } from "@/lib/formularios";
import { formatearRut } from "@/lib/rut";
import type { Tables } from "@/lib/supabase/database.types";
import { PREVISIONES } from "./esquema";
import { ATRAS } from "@/components/transicion";

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;
type Paciente = Pick<
  Tables<"pacientes">,
  | "rut"
  | "nombres"
  | "apellidos"
  | "fecha_nacimiento"
  | "sexo"
  | "email"
  | "telefono"
  | "direccion"
  | "comuna"
  | "prevision"
  | "acepta_recordatorios"
>;

export function FormularioPaciente({
  accion,
  paciente,
  volverA,
  textoBoton,
}: {
  accion: Accion;
  paciente?: Paciente;
  volverA: string;
  textoBoton: string;
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial);
  const v = estado.valores;
  const valor = (campo: keyof Paciente) => v?.[campo] ?? (paciente?.[campo] as string | null) ?? "";
  const e = estado.errores ?? {};
  const aceptaRecordatorios = v ? v.acepta_recordatorios === "on" : (paciente?.acepta_recordatorios ?? false);

  return (
    <form action={enviar} className="space-y-6" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {Object.keys(e).length > 0 && <Aviso tipo="error">Revisa los campos marcados en rojo.</Aviso>}

      <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-superficie p-4 shadow-sm sm:p-5">
        <legend className="px-1 text-base font-semibold text-slate-900">Datos personales</legend>
        <CampoTexto
          label="RUT"
          name="rut"
          required
          autoComplete="off"
          placeholder="12.345.678-5"
          defaultValue={valor("rut") ? formatearRut(valor("rut")) : ""}
          onBlur={(ev) => (ev.currentTarget.value = formatearRut(ev.currentTarget.value))}
          error={e.rut}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoTexto label="Nombres" name="nombres" required autoComplete="off" defaultValue={valor("nombres")} error={e.nombres} />
          <CampoTexto label="Apellidos" name="apellidos" required autoComplete="off" defaultValue={valor("apellidos")} error={e.apellidos} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoTexto
            label="Fecha de nacimiento"
            name="fecha_nacimiento"
            type="date"
            defaultValue={valor("fecha_nacimiento")}
            error={e.fecha_nacimiento}
          />
          <CampoSelect
            label="Sexo"
            name="sexo"
            defaultValue={valor("sexo")}
            error={e.sexo}
            opciones={[
              { valor: "", texto: "Sin especificar" },
              { valor: "F", texto: "Femenino" },
              { valor: "M", texto: "Masculino" },
              { valor: "X", texto: "Otro" },
            ]}
          />
        </div>
        <CampoSelect
          label="Previsión"
          name="prevision"
          defaultValue={valor("prevision")}
          error={e.prevision}
          opciones={[{ valor: "", texto: "Sin especificar" }, ...PREVISIONES.map((p) => ({ valor: p, texto: p }))]}
        />
      </fieldset>

      <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-superficie p-4 shadow-sm sm:p-5">
        <legend className="px-1 text-base font-semibold text-slate-900">Contacto</legend>
        <CampoTexto
          label="Correo electrónico"
          name="email"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          autoComplete="off"
          defaultValue={valor("email")}
          error={e.email}
          ayuda="Se usará para los recordatorios de control."
        />
        <CampoTexto
          label="Teléfono"
          name="telefono"
          type="tel"
          inputMode="tel"
          placeholder="+56 9 1234 5678"
          defaultValue={valor("telefono")}
          error={e.telefono}
        />
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <CampoTexto label="Dirección" name="direccion" defaultValue={valor("direccion")} error={e.direccion} />
          <CampoTexto label="Comuna" name="comuna" defaultValue={valor("comuna")} error={e.comuna} />
        </div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-marca-200 bg-marca-50 p-3.5">
          <input
            type="checkbox"
            name="acepta_recordatorios"
            defaultChecked={aceptaRecordatorios}
            className="mt-0.5 size-5 shrink-0 accent-marca-600"
          />
          <span className="text-sm text-slate-700">
            <span className="block font-semibold text-slate-900">Acepta recordatorios por correo</span>
            El paciente autoriza que se le envíen correos para recordarle sus controles y exámenes.
          </span>
        </label>
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link transitionTypes={ATRAS} href={volverA} className={clasesBotonSecundario}>
          Cancelar
        </Link>
        <BotonEnviar>{textoBoton}</BotonEnviar>
      </div>
    </form>
  );
}
