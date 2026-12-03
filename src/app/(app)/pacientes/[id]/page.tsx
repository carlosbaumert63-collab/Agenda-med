import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { z } from "zod";
import { Cargando, clasesBotonSecundario } from "@/components/ui";
import { plantillaEfectiva, sugerenciasDiagnostico } from "@/lib/evolucion";
import { calcularEdad, formatearFecha, formatearFechaHora, hoyEnChile } from "@/lib/fechas";
import { formatearRut } from "@/lib/rut";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import { eliminarPaciente, guardarFichaClinica, registrarEvolucion } from "../actions";
import { BotonEliminarPaciente, FormularioEvolucion } from "./formularios-clinicos";
import { PanelAntecedentes } from "./panel-antecedentes";
import { PestanasHistorial } from "./pestanas-historial";
import { SeccionAgenda } from "./seccion-agenda";
import { CuentaPaciente } from "./cuenta-paciente";
import { SeccionRecetas } from "./seccion-recetas";
import { SeccionResultados } from "./seccion-resultados";
import { ADELANTE, ATRAS, TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Paciente" };

const SEXO: Record<string, string> = { F: "Femenino", M: "Masculino", X: "Otro" };

const COLUMNAS_FICHA =
  "diagnosticos, alergias, morbidos, quirurgicos, gineco_obstetricos, familiares, laborales, tabaco, alcohol, drogas, antecedentes, updated_at";

type Ficha = Pick<
  Tables<"fichas_clinicas">,
  | "diagnosticos"
  | "alergias"
  | "morbidos"
  | "quirurgicos"
  | "gineco_obstetricos"
  | "familiares"
  | "laborales"
  | "tabaco"
  | "alcohol"
  | "drogas"
  | "antecedentes"
  | "updated_at"
>;

function Dato({ etiqueta, children, ancho = "" }: { etiqueta: string; children: ReactNode; ancho?: string }) {
  return (
    <div className={`min-w-0 ${ancho}`}>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{etiqueta}</dt>
      <dd className="mt-0.5 truncate font-medium text-slate-900">{children || "—"}</dd>
    </div>
  );
}

/** Datos del paciente, arriba de todo (como en una ficha clínica). */
function CabeceraPaciente({ p, ficha, esMedico }: { p: Tables<"pacientes">; ficha: Ficha | null; esMedico: boolean }) {
  const nombre = `${p.nombres} ${p.apellidos}`;
  const alergias = ficha?.alergias?.trim();
  return (
    <section aria-labelledby="nombre-paciente" className="rounded-2xl border border-slate-200 bg-superficie shadow-sm">
      <div className="flex items-start gap-3 p-3.5 sm:gap-4 sm:p-5">
        <span
          aria-hidden="true"
          className="hidden size-14 shrink-0 items-center justify-center rounded-2xl bg-marca-600 text-lg font-bold text-white sm:flex"
        >
          {p.nombres[0]}
          {p.apellidos[0]}
        </span>
        <div className="min-w-0 flex-1">
          <h1 id="nombre-paciente" className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {nombre}
          </h1>
          <p className="text-slate-600">
            <span className="tabular-nums">{formatearRut(p.rut)}</span>
            {p.fecha_nacimiento && ` · ${calcularEdad(p.fecha_nacimiento)} años`}
            {p.sexo && SEXO[p.sexo] && ` · ${SEXO[p.sexo]}`}
          </p>
          {esMedico && (
            <p className="mt-2 flex flex-wrap gap-1.5">
              {alergias ? (
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-sm font-semibold text-red-700">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="size-4 shrink-0" aria-hidden="true">
                    <path d="M12 9v4M12 17h.01" strokeLinecap="round" />
                    <path d="M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" strokeLinejoin="round" />
                  </svg>
                  <span className="truncate">Alergias: {alergias}</span>
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-sm text-slate-600">
                  {ficha ? "Sin alergias registradas" : "Alergias sin registrar"}
                </span>
              )}
            </p>
          )}
        </div>
        <Link
          transitionTypes={ADELANTE}
          href={`/pacientes/${p.id}/editar`}
          className={`${clasesBotonSecundario} shrink-0 px-3 py-2 text-sm`}
        >
          Editar
        </Link>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 px-3.5 py-3 sm:px-5 sm:py-4 md:grid-cols-3 xl:grid-cols-6">
        <Dato etiqueta="Nacimiento">{p.fecha_nacimiento && formatearFecha(p.fecha_nacimiento)}</Dato>
        <Dato etiqueta="Previsión">{p.prevision}</Dato>
        <Dato etiqueta="Teléfono">
          {p.telefono && (
            <a href={`tel:${p.telefono.replace(/\s/g, "")}`} className="text-marca-700 underline-offset-2 hover:underline">
              {p.telefono}
            </a>
          )}
        </Dato>
        <Dato etiqueta="Comuna">{p.comuna}</Dato>
        <Dato etiqueta="Correo" ancho="col-span-2 md:col-span-1 xl:col-span-2">
          {p.email && (
            <a href={`mailto:${p.email}`} title={p.email} className="text-marca-700 underline-offset-2 hover:underline">
              {p.email}
            </a>
          )}
        </Dato>
        <Dato etiqueta="Dirección" ancho="col-span-2 md:col-span-2 xl:col-span-3">
          {p.direccion}
        </Dato>
        <Dato etiqueta="Recordatorios" ancho="col-span-2 md:col-span-1 xl:col-span-3">
          {p.acepta_recordatorios && p.consentimiento_at ? (
            <span title={`Consentimiento registrado el ${formatearFechaHora(p.consentimiento_at)}`}>
              <span className="mr-1.5 inline-block size-2 rounded-full bg-emerald-500 align-middle" aria-hidden="true" />
              Acepta recibir por correo
            </span>
          ) : (
            <Link
              transitionTypes={ADELANTE}
              href={`/pacientes/${p.id}/editar`}
              className="text-marca-700 underline-offset-2 hover:underline"
            >
              <span className="mr-1.5 inline-block size-2 rounded-full bg-amber-400 align-middle" aria-hidden="true" />
              No · registrar consentimiento
            </Link>
          )}
        </Dato>
      </dl>
    </section>
  );
}

function IconoAccion({ d, clases = "size-4" }: { d: string; clases?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`${clases} shrink-0`} aria-hidden="true">
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const ICONOS = {
  agenda: "M8 2.5v4M16 2.5v4M3.5 10h17M5.5 4.5h13a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z",
  receta: "M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12.5h5M10 16h5",
  orden: "M9 3.5h6M10 3.5v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9v-6M7.5 15h9",
  certificado: "M6 3.5h12v17H6zM9 8h6M9 11.5h6M9.5 16.5l1.5 1.5 3.5-3.5",
  informe: "M6 3.5h12v17H6zM9 8h6M9 11.5h6M9 15h4",
};

const clasesPildora =
  "inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-superficie px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-marca-200 hover:text-marca-700 active:scale-[0.97]";

/** Secretaria: agendar. Médico en el teléfono: saltos a cada parte de la ficha (es larga). */
function AccionesRapidas({ pacienteId, esMedico }: { pacienteId: string; esMedico: boolean }) {
  const saltos = esMedico
    ? [
        { href: "#antecedentes", texto: "Antecedentes" },
        { href: "#evolucion", texto: "Evolución" },
        { href: "#documentos", texto: "Documentos" },
        { href: "#historial", texto: "Historial" },
      ]
    : [];
  return (
    <nav aria-label="Acciones del paciente" className={`-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 ${esMedico ? "@4xl:hidden" : ""}`}>
      <ul className="flex gap-2">
        <li className="shrink-0">
          <Link transitionTypes={ADELANTE} href={`/agenda/nueva?paciente=${pacienteId}`} className={clasesPildora}>
            <span className="text-marca-600">
              <IconoAccion d={ICONOS.agenda} />
            </span>
            Agendar cita
          </Link>
        </li>
        {saltos.map((a) => (
          <li key={a.href} className="shrink-0">
            <a href={a.href} className={clasesPildora}>
              {a.texto}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Campo({ titulo, texto }: { titulo: string; texto: string | null }) {
  if (!texto?.trim()) return null;
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{titulo}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap text-slate-800">{texto}</dd>
    </div>
  );
}

type Nota = {
  id: string;
  fecha: string;
  contenido: string | null;
  motivo: string | null;
  examen_fisico: string | null;
  diagnostico: string | null;
  indicaciones: string | null;
};

/** Encabezado de color de las secciones principales (como las barras de una ficha clínica). */
function Encabezado({ id, titulo, children }: { id: string; titulo: string; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-t-2xl border-b border-marca-200 bg-marca-50 px-3.5 py-2 sm:px-5">
      <h2 id={id} className="text-base font-semibold text-marca-800">
        {titulo}
      </h2>
      {children}
    </div>
  );
}

/** Anamnesis y evolución: registrar la atención de hoy. */
function SeccionEvolucion({
  pacienteId,
  plantilla,
  diagnosticos,
  conFirma,
}: {
  pacienteId: string;
  plantilla: string;
  diagnosticos: string[];
  conFirma: boolean;
}) {
  return (
    <section id="evolucion" aria-labelledby="titulo-evolucion" className="scroll-mt-20 rounded-2xl border border-slate-200 bg-superficie shadow-sm">
      <Encabezado id="titulo-evolucion" titulo="Anamnesis y evolución">
        <span className="rounded-full bg-superficie px-2.5 py-0.5 text-xs font-medium text-slate-600">Solo médico</span>
      </Encabezado>
      <div className="p-3.5 sm:p-5">
        <FormularioEvolucion
          accion={registrarEvolucion.bind(null, pacienteId, plantilla)}
          hoy={hoyEnChile()}
          plantilla={plantilla}
          diagnosticos={diagnosticos}
          pacienteId={pacienteId}
          conFirma={conFirma}
        />
      </div>
    </section>
  );
}

/** Documentos para el paciente: receta, orden de exámenes, certificado e informe de la atención. */
function SeccionDocumentos({ pacienteId, informe }: { pacienteId: string; informe: { url: string; fecha: string } | null }) {
  const enlaces = [
    { href: `/pacientes/${pacienteId}/recetas/nueva`, texto: "Receta", icono: ICONOS.receta },
    { href: `/pacientes/${pacienteId}/orden-examenes`, texto: "Orden de exámenes", icono: ICONOS.orden },
    { href: `/pacientes/${pacienteId}/certificado`, texto: "Certificado", icono: ICONOS.certificado },
  ];
  const clases =
    "flex min-h-14 items-center gap-2.5 rounded-xl border border-slate-200 bg-superficie px-3 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-marca-300 hover:text-marca-700 active:scale-[0.98]";
  return (
    <section id="documentos" aria-labelledby="titulo-documentos" className="scroll-mt-20 rounded-2xl border border-slate-200 bg-superficie shadow-sm">
      <Encabezado id="titulo-documentos" titulo="Documentos" />
      <div className="p-3.5 sm:p-5">
        <ul className="grid grid-cols-2 gap-2 @3xl:grid-cols-4">
          {enlaces.map((e) => (
            <li key={e.href}>
              <Link transitionTypes={ADELANTE} href={e.href} className={clases}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-marca-50 text-marca-700">
                  <IconoAccion d={e.icono} />
                </span>
                <span className="leading-tight">{e.texto}</span>
              </Link>
            </li>
          ))}
          <li>
            {informe ? (
              <a href={informe.url} target="_blank" rel="noopener" className={clases}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-marca-50 text-marca-700">
                  <IconoAccion d={ICONOS.informe} />
                </span>
                <span className="leading-tight">
                  Informe
                  <span className="block text-xs font-normal text-slate-500">Atención del {formatearFecha(informe.fecha)}</span>
                </span>
              </a>
            ) : (
              <span className={`${clases} cursor-default text-slate-400 shadow-none hover:border-slate-200 hover:text-slate-400`}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                  <IconoAccion d={ICONOS.informe} />
                </span>
                <span className="leading-tight">
                  Informe
                  <span className="block text-xs font-normal">Guarda una evolución</span>
                </span>
              </span>
            )}
          </li>
        </ul>
        <p className="mt-3 text-xs text-slate-500">
          Recetas, órdenes y certificados quedan guardados en «Recetas y órdenes» del historial.
        </p>
      </div>
    </section>
  );
}

/** Consultas previas: todas las atenciones registradas, la más reciente abierta. */
function ConsultasPrevias({ notas, pdf }: { notas: Nota[]; pdf: (id: string) => string }) {
  return (
    <section aria-labelledby="titulo-consultas" className="rounded-2xl border border-slate-200 bg-superficie p-3.5 shadow-sm sm:p-5">
      <h3 id="titulo-consultas" className="mb-3 flex items-baseline justify-between text-base font-semibold text-slate-900">
        Consultas previas
        <span className="text-sm font-normal text-slate-500">{notas.length}</span>
      </h3>
      {notas.length ? (
        <ol className="space-y-2">
          {notas.map((n, i) => {
            const resumen = (n.motivo ?? n.contenido ?? "").replace(/\s+/g, " ").trim();
            return (
              <li key={n.id}>
                <details open={i === 0} className="group rounded-xl border border-slate-200 bg-slate-50/60 open:bg-superficie">
                  <summary className="flex cursor-pointer list-none items-start gap-2 px-3 py-2.5">
                    <span className="mt-0.5 text-slate-400 transition group-open:rotate-90" aria-hidden="true">
                      ›
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-sm font-semibold text-marca-700">{formatearFecha(n.fecha)}</span>
                        {n.diagnostico && (
                          <span className="max-w-full truncate rounded-full bg-marca-50 px-2 py-0.5 text-xs font-semibold text-marca-700">
                            {n.diagnostico.split("\n")[0]}
                          </span>
                        )}
                      </span>
                      {resumen && <span className="mt-0.5 block truncate text-sm text-slate-600 group-open:hidden">{resumen}</span>}
                    </span>
                  </summary>
                  <div className="border-t border-slate-100 px-3 pb-3 pt-2.5">
                    <dl className="space-y-2 text-[15px]">
                      <Campo titulo="Motivo y anamnesis" texto={n.motivo} />
                      <Campo titulo="Examen físico" texto={n.examen_fisico} />
                      <Campo titulo="Diagnóstico" texto={n.diagnostico} />
                      <Campo titulo="Indicaciones" texto={n.indicaciones} />
                      <Campo titulo="Nota" texto={n.contenido} />
                    </dl>
                    <a
                      href={pdf(n.id)}
                      target="_blank"
                      rel="noopener"
                      className="mt-3 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-superficie px-2 py-1 text-xs font-semibold text-slate-700 hover:border-marca-200 hover:text-marca-700"
                    >
                      <IconoAccion d={ICONOS.receta} clases="size-3.5" />
                      Informe PDF
                    </a>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-sm text-slate-500">Aún no hay atenciones registradas. Al guardar una evolución aparece aquí.</p>
      )}
    </section>
  );
}

async function DetallePaciente({ params }: { params: PageProps<"/pacientes/[id]">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const sesion = await obtenerSesion();
  const supabase = await createClient();
  const [{ data: p }, { data: ficha }, { data: notas }, { data: consulta }] = await Promise.all([
    supabase.from("pacientes").select("*").eq("id", id).maybeSingle(),
    sesion.esMedico
      ? supabase.from("fichas_clinicas").select(COLUMNAS_FICHA).eq("paciente_id", id).maybeSingle<Ficha>()
      : Promise.resolve({ data: null }),
    sesion.esMedico
      ? supabase
          .from("notas_clinicas")
          .select("id, fecha, contenido, motivo, examen_fisico, diagnostico, indicaciones, created_at")
          .eq("paciente_id", id)
          .order("fecha", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(200)
      : Promise.resolve({ data: null }),
    sesion.esMedico
      ? supabase
          .from("consultas")
          .select("plantilla_examen_fisico, especialidad, firma_actualizada_at")
          .eq("id", sesion.consulta.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!p) notFound();

  const nombre = `${p.nombres} ${p.apellidos}`;
  const agenda = (
    <SeccionAgenda pacienteId={p.id} aceptaRecordatorios={Boolean(p.acepta_recordatorios && p.email)} />
  );

  if (!sesion.esMedico) {
    return (
      <div className="escalonado space-y-3 sm:space-y-4">
        <Link transitionTypes={ATRAS} href="/pacientes" className="inline-block text-sm font-medium text-marca-700">
          ‹ Pacientes
        </Link>
        <CabeceraPaciente p={p} ficha={null} esMedico={false} />
        <AccionesRapidas pacienteId={p.id} esMedico={false} />
        <div className="space-y-3 sm:space-y-4 @3xl:max-w-3xl">
          {agenda}
          <CuentaPaciente pacienteId={p.id} esMedico={false} />
        </div>
      </div>
    );
  }

  const conFirma = Boolean(consulta?.firma_actualizada_at);
  const pdf = (notaId: string) => `/pacientes/${p.id}/evolucion/${notaId}/pdf${conFirma ? "?firma=1" : ""}`;
  const plantilla = plantillaEfectiva(consulta?.plantilla_examen_fisico, consulta?.especialidad);
  const diagnosticos = sugerenciasDiagnostico([ficha?.diagnosticos, ...(notas ?? []).map((n) => n.diagnostico)]);
  const ultima = notas?.[0];

  return (
    <div className="escalonado space-y-3 sm:space-y-4">
      <Link transitionTypes={ATRAS} href="/pacientes" className="inline-block text-sm font-medium text-marca-700">
        ‹ Pacientes
      </Link>

      <CabeceraPaciente p={p} ficha={ficha} esMedico />
      <AccionesRapidas pacienteId={p.id} esMedico />

      {/* Computador: la ficha a la izquierda y el historial a la derecha. */}
      <div className="space-y-3 sm:space-y-4 @4xl:grid @4xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] @4xl:items-start @4xl:gap-5 @4xl:space-y-0">
        <div className="space-y-3 sm:space-y-4 @4xl:space-y-5">
          <PanelAntecedentes
            accion={guardarFichaClinica.bind(null, p.id)}
            ficha={ficha}
            sexo={p.sexo}
            actualizado={ficha?.updated_at ? formatearFechaHora(ficha.updated_at) : null}
          />
          <SeccionEvolucion pacienteId={p.id} plantilla={plantilla} diagnosticos={diagnosticos} conFirma={conFirma} />
          <SeccionDocumentos pacienteId={p.id} informe={ultima ? { url: pdf(ultima.id), fecha: ultima.fecha } : null} />
        </div>

        <div className="space-y-3 sm:space-y-4 @4xl:sticky @4xl:top-20 @4xl:max-h-[calc(100dvh-6rem)] @4xl:space-y-5 @4xl:overflow-y-auto @4xl:overscroll-contain @4xl:rounded-2xl xl:top-6 xl:max-h-[calc(100dvh-3rem)]">
          <PestanasHistorial
            pestanas={[
              { id: "consultas", titulo: "Consultas previas", contenido: <ConsultasPrevias notas={notas ?? []} pdf={pdf} /> },
              { id: "examenes", titulo: "Exámenes", contenido: <SeccionResultados pacienteId={p.id} /> },
              { id: "recetas", titulo: "Recetas y órdenes", contenido: <SeccionRecetas pacienteId={p.id} /> },
              { id: "citas", titulo: "Citas", contenido: agenda },
            ]}
          />
          <CuentaPaciente pacienteId={p.id} esMedico />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <BotonEliminarPaciente accion={eliminarPaciente.bind(null, p.id)} nombre={nombre} />
      </div>
    </div>
  );
}

export default function PaginaPaciente({ params }: PageProps<"/pacientes/[id]">) {
  return (
    <TransicionPagina>
      <div>
        <Suspense fallback={<Cargando />}>
          <DetallePaciente params={params} />
        </Suspense>
      </div>
    </TransicionPagina>
  );
}
