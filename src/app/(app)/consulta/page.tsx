import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { Cargando, Tarjeta, clasesBotonSecundario } from "@/components/ui";
import { fechaEnChile, formatearFecha, formatearFechaHora, horaEnChile } from "@/lib/fechas";
import { correoConfigurado, enModoPrueba, remitenteActual } from "@/lib/recordatorios/resend";
import { obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { anularInvitacion, quitarAcceso } from "./actions";
import {
  FormularioCorreoPrueba,
  FormularioDatosConsulta,
  FormularioInvitacion,
  FormularioDatosReceta,
  FormularioFirma,
  FormularioPerfilBuscador,
  FormularioColores,
  FormularioPlantillaExamen,
} from "./formularios";
import Link from "next/link";
import { quitarFirma } from "./actions";
import { ESPECIALIDADES, PREVISIONES_ATENCION } from "@/lib/portal";
import { plantillaEfectiva, sugerenciaExamen } from "@/lib/evolucion";
import { leerEtiquetas } from "@/lib/colores";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Consulta" };

async function urlRegistro() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const protocolo = h.get("x-forwarded-proto") ?? "https";
  return host
    ? `${protocolo}://${host}/registro?modo=invitacion`
    : `${process.env.NEXT_PUBLIC_SITE_URL}/registro?modo=invitacion`;
}

async function ContenidoConsulta() {
  const sesion = await obtenerSesionMedico();
  const supabase = await createClient();
  const [{ data: consulta }, { data: miembros }, { data: invitaciones }, { data: historialControles }, { data: historialCitas }, url] = await Promise.all([
    supabase
      .from("consultas")
      .select(
        "nombre, telefono, direccion, email_contacto, recordatorios_activos, visible_en_buscador, especialidad, comuna, previsiones, valor_consulta, medico_rut, medico_registro, tamano_receta, firma_actualizada_at, plantilla_examen_fisico, etiquetas_color",
      )
      .eq("id", sesion.consulta.id)
      .single(),
    supabase.from("miembros").select("id, nombre_completo, email, rol").order("created_at"),
    supabase
      .from("invitaciones")
      .select("id, email, created_at")
      .is("aceptada_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("recordatorios")
      .select("id, created_at, estado, email, fecha_control, detalle, paciente:pacientes(id, nombres, apellidos)")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("avisos_cita")
      .select("id, created_at, estado, email, inicio, detalle, confirmada_at, cita:citas(paciente:pacientes(nombres, apellidos))")
      .order("created_at", { ascending: false })
      .limit(20),
    urlRegistro(),
  ]);
  // Un solo historial con los avisos de control y los de cita, del más nuevo al más antiguo.
  const historial = [
    ...(historialControles ?? []).map((h) => ({
      id: h.id,
      created_at: h.created_at,
      estado: h.estado,
      detalle: h.detalle,
      quien: h.paciente ? `${h.paciente.nombres} ${h.paciente.apellidos}` : h.email,
      sobre: `control ${formatearFecha(h.fecha_control)}`,
      confirmo: false,
    })),
    ...(historialCitas ?? []).map((h) => ({
      id: h.id,
      created_at: h.created_at,
      estado: h.estado,
      detalle: h.detalle,
      quien: h.cita?.paciente ? `${h.cita.paciente.nombres} ${h.cita.paciente.apellidos}` : h.email,
      sobre: `hora ${formatearFecha(fechaEnChile(h.inicio))}, ${horaEnChile(h.inicio)}`,
      confirmo: Boolean(h.confirmada_at),
    })),
  ]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 20);
  const servicioListo = correoConfigurado();
  const { data: firma } = consulta?.firma_actualizada_at
    ? await supabase.storage.from("firmas").createSignedUrl(`${sesion.consulta.id}/firma`, 600)
    : { data: null };

  return (
    // En computador las tarjetas se reparten en dos columnas (mismo orden que en el celular).
    <div className="space-y-3 sm:space-y-4 @4xl:columns-2 @4xl:gap-5 @4xl:space-y-0 @4xl:[&>*]:mb-5 [&>*]:break-inside-avoid">
      <Tarjeta titulo="Datos de la consulta">
        {consulta && <FormularioDatosConsulta consulta={consulta} emailMedico={sesion.email} />}
      </Tarjeta>

      <Tarjeta titulo="Perfil en el buscador">
        {consulta && (
          <FormularioPerfilBuscador
            perfil={consulta}
            especialidades={ESPECIALIDADES}
            previsionesPosibles={PREVISIONES_ATENCION}
          />
        )}
      </Tarjeta>

      <div id="datos-receta" className="scroll-mt-24">
        <Tarjeta titulo="Datos para recetas">
          {consulta && <FormularioDatosReceta datos={consulta} />}
          <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
            {firma?.signedUrl && (
              <div className="flex items-end justify-between gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={firma.signedUrl} alt="Tu firma y timbre" className="h-16 w-auto max-w-[220px] object-contain" />
                </div>
                <BotonConfirmar accion={quitarFirma} pregunta="¿Quitar la imagen de tu firma? Las recetas saldrán con la línea para firmar a mano.">
                  Quitar firma
                </BotonConfirmar>
              </div>
            )}
            <FormularioFirma hayFirma={Boolean(firma?.signedUrl)} />
            <p className="text-sm text-slate-500">
              Al hacer una receta eliges si incluir esta imagen. Una firma escaneada no es firma electrónica avanzada:
              alguna farmacia podría pedir la receta firmada a mano.
            </p>
          </div>
          <div className="mt-4 border-t border-slate-100 pt-4">
            <Link href="/consulta/plantillas" className="text-sm font-semibold text-marca-700 underline-offset-2 hover:underline">
              Plantillas de exámenes por medicamento ›
            </Link>
          </div>
        </Tarjeta>
      </div>

      <Tarjeta titulo="Plantilla del examen físico">
        <FormularioPlantillaExamen
          plantilla={plantillaEfectiva(consulta?.plantilla_examen_fisico, consulta?.especialidad)}
          sugerida={sugerenciaExamen(consulta?.especialidad)}
        />
      </Tarjeta>

      <section id="colores" className="scroll-mt-20">
        <Tarjeta titulo="Colores de la agenda">
          <FormularioColores etiquetas={leerEtiquetas(consulta?.etiquetas_color)} />
        </Tarjeta>
      </section>

      <Tarjeta titulo="Recordatorios por correo">
        <div className="space-y-4">
          <p className="flex items-start gap-2 text-sm text-slate-700">
            <span
              className={`mt-1 size-2.5 shrink-0 rounded-full ${servicioListo ? (enModoPrueba() ? "bg-amber-400" : "bg-emerald-500") : "bg-red-400"}`}
              aria-hidden="true"
            />
            <span>
              {!servicioListo
                ? "El servicio de correos aún no está configurado. Los recordatorios no se están enviando."
                : enModoPrueba()
                  ? "Modo prueba: los correos solo llegan al dueño de la cuenta de Resend. Para escribir a pacientes falta verificar un dominio propio."
                  : `Activo. Los correos salen desde ${remitenteActual()}.`}
              {servicioListo && consulta && !consulta.recordatorios_activos
                ? " Están desactivados para tu consulta (actívalos arriba)."
                : servicioListo
                  ? " Cada mañana, alrededor de las 9:00, se revisan los controles y se envían los avisos que correspondan."
                  : ""}
            </span>
          </p>
          {servicioListo && (
            <FormularioCorreoPrueba
              emailInicial={consulta?.email_contacto ?? sesion.email}
              modoPrueba={enModoPrueba()}
            />
          )}
          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold text-slate-700">Últimos envíos</h3>
            {historial.length ? (
              <ul className="mt-2 divide-y divide-slate-100">
                {historial.map((h) => (
                  <li key={h.id} className="flex items-start gap-3 py-2.5 text-sm">
                    <span
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${h.estado === "enviado" ? "bg-emerald-500" : "bg-red-500"}`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-slate-900">
                        {h.quien}
                      </span>
                      <span className="block text-slate-500">
                        {h.estado === "enviado" ? "Enviado" : "Error"} el {formatearFechaHora(h.created_at)} · {h.sobre}
                        {h.confirmo && <span className="font-medium text-emerald-700"> · confirmó asistencia</span>}
                        {h.estado === "error" && h.detalle ? ` · ${h.detalle}` : ""}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Aún no se ha enviado ningún recordatorio.</p>
            )}
          </div>
        </div>
      </Tarjeta>

      <Tarjeta titulo="Respaldo de datos">
        <p className="text-sm text-slate-700">
          Descarga un Excel con tus pacientes, citas, controles, recetas, resultados de exámenes, fichas clínicas y notas. Contiene datos de
          salud: guárdalo en un lugar seguro.
        </p>
        <a href="/consulta/respaldo" download className={`${clasesBotonSecundario} mt-3 w-full sm:w-auto`}>
          Descargar respaldo (Excel)
        </a>
      </Tarjeta>

      <Tarjeta titulo="Equipo">
        <ul className="divide-y divide-slate-100">
          {(miembros ?? []).map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900">
                  {m.nombre_completo}
                  {m.id === sesion.userId && <span className="font-normal text-slate-500"> (tú)</span>}
                </p>
                <p className="truncate text-sm text-slate-500">
                  {m.rol === "medico" ? "Médico" : "Secretaria"} · {m.email}
                </p>
              </div>
              {m.id !== sesion.userId && (
                <BotonConfirmar
                  accion={quitarAcceso.bind(null, m.id)}
                  pregunta={`¿Quitar el acceso de ${m.nombre_completo}? Ya no podrá entrar a la agenda.`}
                >
                  Quitar acceso
                </BotonConfirmar>
              )}
            </li>
          ))}
        </ul>
      </Tarjeta>

      <Tarjeta titulo="Invitar secretaria">
        <p className="mb-4 text-sm text-slate-600">
          Tu secretaria podrá ver la lista de pacientes y sus datos de contacto, y registrar o editar pacientes.
          No verá fichas clínicas ni notas de consulta.
        </p>
        <FormularioInvitacion urlRegistro={url} />

        {invitaciones && invitaciones.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold text-slate-700">Invitaciones pendientes</h3>
            <ul className="mt-2 divide-y divide-slate-100">
              {invitaciones.map((inv) => (
                <li key={inv.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-slate-900">{inv.email}</p>
                    <p className="text-xs text-slate-500">
                      Invitada el {formatearFechaHora(inv.created_at)} · aún no crea su cuenta
                    </p>
                  </div>
                  <BotonConfirmar
                    accion={anularInvitacion.bind(null, inv.id)}
                    pregunta={`¿Anular la invitación de ${inv.email}?`}
                  >
                    Anular
                  </BotonConfirmar>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Tarjeta>
    </div>
  );
}

export default function PaginaConsulta() {
  return (
    <TransicionPagina>
      <div className="escalonado space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Consulta</h1>
          <Link
            href="/estadisticas"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-superficie px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-marca-200 hover:text-marca-700 xl:hidden"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="size-4 text-marca-600" aria-hidden="true">
              <path d="M4 20.5h16M7 17V11M12 17V6M17 17v-4" strokeLinecap="round" />
            </svg>
            Estadísticas
          </Link>
        </div>
        <Suspense fallback={<Cargando />}>
          <ContenidoConsulta />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
