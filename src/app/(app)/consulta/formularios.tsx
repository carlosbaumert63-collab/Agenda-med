"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { BotonEnviar } from "@/components/boton-enviar";
import { Aviso, CampoSelect, CampoTexto, clasesBotonSecundario } from "@/components/ui";
import { estadoInicial } from "@/lib/formularios";
import {
  enviarCorreoPrueba,
  guardarConsulta,
  guardarColores,
  guardarDatosReceta,
  guardarPerfilBuscador,
  guardarPlantillaExamen,
  invitarSecretaria,
  subirFirma,
} from "./actions";
import { formatearRut } from "@/lib/rut";
import { CLASES_COLOR, COLORES_CITA, type ColorCita } from "@/lib/colores";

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
          Cada mañana se envía un correo a los pacientes cuyo control se acerca y a quienes tienen hora al día siguiente, con un botón para confirmar asistencia (solo a quienes lo autorizaron).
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

const COMUNAS_FRECUENTES = [
  "Santiago",
  "Providencia",
  "Las Condes",
  "Vitacura",
  "Ñuñoa",
  "La Florida",
  "Maipú",
  "Puente Alto",
  "San Miguel",
  "La Reina",
  "Lo Barnechea",
  "Viña del Mar",
  "Valparaíso",
  "Concepción",
  "Temuco",
  "La Serena",
  "Antofagasta",
  "Rancagua",
  "Talca",
  "Puerto Montt",
];

export function FormularioPerfilBuscador({
  perfil,
  especialidades,
  previsionesPosibles,
}: {
  perfil: {
    visible_en_buscador: boolean;
    especialidad: string | null;
    comuna: string | null;
    previsiones: string[];
    valor_consulta: number | null;
  };
  especialidades: readonly string[];
  previsionesPosibles: readonly string[];
}) {
  const [estado, enviar] = useActionState(guardarPerfilBuscador, estadoInicial);
  const v = estado.valores;
  const e = estado.errores ?? {};
  const visible = v ? v.visible_en_buscador === "on" : perfil.visible_en_buscador;
  const previsiones = v ? (v.previsiones ? v.previsiones.split(",") : []) : perfil.previsiones;

  return (
    <form action={enviar} className="space-y-4" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-marca-200 bg-marca-50 p-3.5">
        <input
          type="checkbox"
          name="visible_en_buscador"
          defaultChecked={visible}
          className="mt-0.5 size-5 shrink-0 accent-marca-600"
        />
        <span className="text-sm text-slate-700">
          <span className="block font-semibold text-slate-900">Aparecer en el buscador de pacientes</span>
          Los pacientes podrán encontrarte y pedirte hora. Las solicitudes te llegan a «Solicitudes».
        </span>
      </label>
      <CampoSelect
        label="Especialidad"
        name="especialidad"
        defaultValue={v?.especialidad ?? perfil.especialidad ?? ""}
        error={e.especialidad}
        opciones={[{ valor: "", texto: "Elige tu especialidad" }, ...especialidades.map((x) => ({ valor: x, texto: x }))]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto
          label="Comuna"
          name="comuna"
          list="comunas-frecuentes"
          autoComplete="off"
          placeholder="Ej: Providencia"
          defaultValue={v?.comuna ?? perfil.comuna ?? ""}
          error={e.comuna}
        />
        <CampoTexto
          label="Valor de la consulta"
          name="valor_consulta"
          inputMode="numeric"
          placeholder="Ej: 45000"
          defaultValue={v?.valor_consulta ?? (perfil.valor_consulta != null ? String(perfil.valor_consulta) : "")}
          error={e.valor_consulta}
          ayuda="En pesos. Déjalo vacío si prefieres no mostrarlo."
        />
      </div>
      <datalist id="comunas-frecuentes">
        {COMUNAS_FRECUENTES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-slate-700">Previsiones que atiendes</legend>
        <div className="flex flex-wrap gap-2">
          {previsionesPosibles.map((p) => (
            <label
              key={p}
              className="cursor-pointer rounded-full border border-slate-300 bg-superficie px-4 py-2 text-sm font-semibold text-slate-700 transition has-checked:border-marca-500 has-checked:bg-marca-50 has-checked:text-marca-700 has-focus-visible:ring-2 has-focus-visible:ring-marca-500"
            >
              <input type="checkbox" name="previsiones" value={p} defaultChecked={previsiones.includes(p)} className="sr-only" />
              {p}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="text-sm text-slate-500">
        En el buscador también aparecen tu nombre, el nombre de la consulta y la dirección de «Datos de la consulta».
      </p>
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

export function FormularioDatosReceta({
  datos,
}: {
  datos: { medico_rut: string | null; medico_registro: string | null; tamano_receta: string };
}) {
  const [estado, enviar] = useActionState(guardarDatosReceta, estadoInicial);
  const v = estado.valores;
  const e = estado.errores ?? {};
  const tamano = v?.tamano_receta ?? datos.tamano_receta;
  return (
    <form action={enviar} className="space-y-4" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto
          label="Tu RUT"
          name="medico_rut"
          autoComplete="off"
          placeholder="12.345.678-5"
          defaultValue={v?.medico_rut ?? (datos.medico_rut ? formatearRut(datos.medico_rut) : "")}
          error={e.medico_rut}
        />
        <CampoTexto
          label="N° de registro (Superintendencia de Salud)"
          name="medico_registro"
          autoComplete="off"
          inputMode="numeric"
          placeholder="Ej: 123456"
          defaultValue={v?.medico_registro ?? datos.medico_registro ?? ""}
          error={e.medico_registro}
        />
      </div>
      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-slate-700">Tamaño de la hoja</legend>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          {[
            ["media_carta", "Media carta"],
            ["carta", "Carta"],
          ].map(([valor, texto]) => (
            <label
              key={valor}
              className="cursor-pointer rounded-lg px-2 py-2.5 text-center text-sm font-semibold text-slate-600 transition has-checked:bg-superficie has-checked:text-marca-700 has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-marca-500"
            >
              <input type="radio" name="tamano_receta" value={valor} defaultChecked={tamano === valor} className="sr-only" />
              {texto}
            </label>
          ))}
        </div>
      </fieldset>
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

export function FormularioFirma({ hayFirma }: { hayFirma: boolean }) {
  const [estado, enviar] = useActionState(subirFirma, estadoInicial);
  return (
    <form action={enviar} className="space-y-3" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
      <div className="space-y-1.5">
        <label htmlFor="campo-firma" className="block text-sm font-medium text-slate-700">
          {hayFirma ? "Cambiar imagen de firma y timbre" : "Imagen de firma y timbre"}
        </label>
        <input
          id="campo-firma"
          name="firma"
          type="file"
          accept="image/png,image/jpeg"
          className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-marca-50 file:px-3 file:py-2 file:font-semibold file:text-marca-700"
        />
        {estado.errores?.firma ? (
          <p className="text-sm text-red-600">{estado.errores.firma}</p>
        ) : (
          <p className="text-sm text-slate-500">
            PNG o JPG de hasta 1 MB. Mejor con fondo blanco o transparente: firma sobre papel blanco, fotografiada de
            cerca.
          </p>
        )}
      </div>
      <BotonEnviar enviando="Subiendo…" className={clasesBotonSecundario}>
        Subir imagen
      </BotonEnviar>
    </form>
  );
}

/** Plantilla del examen físico para la evolución del paciente. */
export function FormularioPlantillaExamen({ plantilla, sugerida }: { plantilla: string; sugerida: string }) {
  const [estado, enviar] = useActionState(guardarPlantillaExamen, estadoInicial);
  const area = useRef<HTMLTextAreaElement>(null);
  const v = estado.valores;
  return (
    <form action={enviar} className="space-y-3" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <p className="text-sm text-slate-600">
        Aparece escrita en «Examen físico» cada vez que registras una evolución: solo completas los valores. Déjala
        vacía si prefieres escribir libre.
      </p>
      <label htmlFor="plantilla-examen" className="sr-only">
        Plantilla del examen físico
      </label>
      <textarea
        ref={area}
        id="plantilla-examen"
        name="plantilla_examen_fisico"
        rows={8}
        defaultValue={v?.plantilla_examen_fisico ?? plantilla}
        aria-invalid={estado.errores?.plantilla_examen_fisico ? true : undefined}
        placeholder={"Ej:\nPresión arterial: \nArticulaciones dolorosas: \nArticulaciones inflamadas: "}
        className="block w-full rounded-xl border border-slate-300 bg-superficie px-3 py-2.5 font-mono text-sm leading-relaxed text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100"
      />
      {estado.errores?.plantilla_examen_fisico && (
        <p className="text-sm text-red-600">{estado.errores.plantilla_examen_fisico}</p>
      )}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {estado.ok && (
          <span role="status" className="mr-auto text-sm font-medium text-emerald-700">
            {estado.ok}
          </span>
        )}
        {sugerida && (
          <button
            type="button"
            onClick={() => {
              if (area.current) area.current.value = sugerida;
            }}
            className={`${clasesBotonSecundario} py-2 text-sm`}
          >
            Usar la sugerida
          </button>
        )}
        <BotonEnviar>Guardar plantilla</BotonEnviar>
      </div>
    </form>
  );
}

/** Nombre de cada color de la agenda, para saber qué significa. */
export function FormularioColores({ etiquetas }: { etiquetas: Partial<Record<ColorCita, string>> }) {
  const [estado, enviar] = useActionState(guardarColores, estadoInicial);
  const v = estado.valores;
  const ejemplos: Partial<Record<ColorCita, string>> = {
    azul: "Ej: Control",
    naranjo: "Ej: Primera consulta",
    turquesa: "Ej: Revisión de exámenes",
    amarillo: "Ej: Sobrecupo",
    rosado: "Ej: Infiltración",
    verde: "Ej: Fonasa",
    violeta: "Ej: Isapre",
    rojo: "Ej: Urgente",
  };
  return (
    <form action={enviar} className="space-y-3" noValidate>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      <p className="text-sm text-slate-600">
        Al agendar puedes darle un color a cada cita. Ponle nombre a los colores que uses y aparecerán en la agenda
        para saber qué es cada uno. Los que dejes vacíos se muestran solo con su color.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {COLORES_CITA.map((c) => (
          <li key={c.clave}>
            <label className="flex items-center gap-2.5">
              <span className={`size-5 shrink-0 rounded-md ${CLASES_COLOR[c.clave].punto}`} aria-hidden="true" />
              <span className="sr-only">Nombre del color {c.nombre.toLowerCase()}</span>
              <input
                name={`color_${c.clave}`}
                autoComplete="off"
                maxLength={40}
                placeholder={`${c.nombre} · ${ejemplos[c.clave] ?? ""}`}
                defaultValue={v?.[`color_${c.clave}`] ?? etiquetas[c.clave] ?? ""}
                aria-invalid={estado.errores?.[`color_${c.clave}`] ? true : undefined}
                className="block w-full min-w-0 rounded-xl border border-slate-300 bg-superficie px-3 py-2 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100"
              />
            </label>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-end gap-3">
        {estado.ok && (
          <span role="status" className="mr-auto text-sm font-medium text-emerald-700">
            {estado.ok}
          </span>
        )}
        <BotonEnviar>Guardar colores</BotonEnviar>
      </div>
    </form>
  );
}
