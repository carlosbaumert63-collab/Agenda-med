import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { z } from "zod";
import { Cargando, Tarjeta, clasesBotonSecundario } from "@/components/ui";
import { plantillaEfectiva, sugerenciasDiagnostico } from "@/lib/evolucion";
import { calcularEdad, formatearFecha, formatearFechaHora, hoyEnChile } from "@/lib/fechas";
import { formatearRut } from "@/lib/rut";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import { eliminarPaciente, guardarFichaClinica, registrarEvolucion } from "../actions";
import { BotonEliminarPaciente, FormularioEvolucion, FormularioFicha } from "./formularios-clinicos";
import { SeccionAgenda } from "./seccion-agenda";
import { CuentaPaciente } from "./cuenta-paciente";
import { SeccionRecetas } from "./seccion-recetas";
import { SeccionResultados } from "./seccion-resultados";
import { ADELANTE, ATRAS, TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Paciente" };

const SEXO: Record<string, string> = { F: "Femenino", M: "Masculino", X: "Otro" };

type Ficha = { diagnosticos: string | null; antecedentes: string | null; alergias: string | null; updated_at: string };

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

function IconoAccion({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4 shrink-0" aria-hidden="true">
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Atajos a lo que más se hace durante una consulta. */
function AccionesRapidas({ pacienteId, esMedico }: { pacienteId: string; esMedico: boolean }) {
  const acciones = [
    { href: `/agenda/nueva?paciente=${pacienteId}`, texto: "Agendar cita", icono: "M8 2.5v4M16 2.5v4M3.5 10h17M5.5 4.5h13a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" },
    ...(esMedico
      ? [
          { href: `/pacientes/${pacienteId}/recetas/nueva`, texto: "Receta", icono: "M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12.5h5M10 16h5" },
          { href: `/pacientes/${pacienteId}/orden-examenes`, texto: "Orden de exámenes", icono: "M9 3.5h6M10 3.5v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9v-6M7.5 15h9" },
          { href: `/pacientes/${pacienteId}/certificado`, texto: "Certificado", icono: "M6 3.5h12v17H6zM9 8h6M9 11.5h6M9.5 16.5l1.5 1.5 3.5-3.5" },
          { href: `/pacientes/${pacienteId}/resultados/nuevo`, texto: "Registrar resultados", icono: "M4 19.5h16M7 16l3.5-4.5 3 2.5L18 8" },
        ]
      : []),
  ];
  return (
    <nav aria-label="Acciones del paciente" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-2">
        {acciones.map((a) => (
          <li key={a.href} className="shrink-0">
            <Link
              transitionTypes={ADELANTE}
              href={a.href}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-superficie px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-marca-200 hover:text-marca-700 active:scale-[0.97]"
            >
              <span className="text-marca-600">
                <IconoAccion d={a.icono} />
              </span>
              {a.texto}
            </Link>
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

function Atencion({ n, pdf }: { n: Nota; pdf: string }) {
  return (
    <li className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <p className="text-sm font-semibold text-marca-700">{formatearFecha(n.fecha)}</p>
        <div className="flex flex-wrap items-center gap-2">
          {n.diagnostico && (
            <p className="rounded-full bg-marca-50 px-2.5 py-0.5 text-xs font-semibold text-marca-700">{n.diagnostico}</p>
          )}
          <a
            href={pdf}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-superficie px-2 py-1 text-xs font-semibold text-slate-700 hover:border-marca-200 hover:text-marca-700"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-3.5" aria-hidden="true">
              <path d="M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12.5h5M10 16h5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Informe PDF
          </a>
        </div>
      </div>
      <dl className="mt-2 space-y-2 text-[15px]">
        <Campo titulo="Motivo" texto={n.motivo} />
        <Campo titulo="Examen físico" texto={n.examen_fisico} />
        <Campo titulo="Indicaciones y plan" texto={n.indicaciones} />
        <Campo titulo="Nota" texto={n.contenido} />
      </dl>
    </li>
  );
}

/** Evolución del paciente: registrar la atención de hoy y ver las anteriores. */
async function SeccionEvolucion({
  pacienteId,
  nombre,
  consultaId,
  ficha,
}: {
  pacienteId: string;
  nombre: string;
  consultaId: string;
  ficha: Ficha | null;
}) {
  const supabase = await createClient();
  const [{ data: notas }, { data: consulta }] = await Promise.all([
    supabase
      .from("notas_clinicas")
      .select("id, fecha, contenido, motivo, examen_fisico, diagnostico, indicaciones, created_at")
      .eq("paciente_id", pacienteId)
      .order("fecha", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("consultas")
      .select("plantilla_examen_fisico, especialidad, firma_actualizada_at")
      .eq("id", consultaId)
      .maybeSingle(),
  ]);
  const plantilla = plantillaEfectiva(consulta?.plantilla_examen_fisico, consulta?.especialidad);
  const diagnosticos = sugerenciasDiagnostico([ficha?.diagnosticos, ...(notas ?? []).map((n) => n.diagnostico)]);
  const VISIBLES = 4;
  const pdf = (notaId: string) =>
    `/pacientes/${pacienteId}/evolucion/${notaId}/pdf${consulta?.firma_actualizada_at ? "?firma=1" : ""}`;

  return (
    <section id="evolucion" aria-labelledby="titulo-evolucion" className="scroll-mt-20 rounded-2xl border border-slate-200 bg-superficie shadow-sm">
      <div className="flex items-center justify-between gap-3 rounded-t-2xl border-b border-marca-200 bg-marca-50 px-3.5 py-2.5 sm:px-5">
        <h2 id="titulo-evolucion" className="text-base font-semibold text-marca-800">
          Evolución del paciente
        </h2>
        <span className="rounded-full bg-superficie px-2.5 py-0.5 text-xs font-medium text-slate-600">Solo médico</span>
      </div>
      <div className="p-3.5 sm:p-5">
        <FormularioEvolucion
          accion={registrarEvolucion.bind(null, pacienteId, plantilla)}
          hoy={hoyEnChile()}
          plantilla={plantilla}
          diagnosticos={diagnosticos}
        />

        <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="mb-3 flex items-baseline justify-between text-sm font-semibold text-slate-900">
            Atenciones anteriores
            <span className="font-normal text-slate-500">{notas?.length ?? 0}</span>
          </h3>
          {notas?.length ? (
            <>
              <ol className="space-y-3">
                {notas.slice(0, VISIBLES).map((n) => (
                  <Atencion key={n.id} n={n} pdf={pdf(n.id)} />
                ))}
              </ol>
              {notas.length > VISIBLES && (
                <details className="group mt-3">
                  <summary className="cursor-pointer list-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-center text-sm font-semibold text-marca-700 hover:bg-slate-50">
                    <span className="group-open:hidden">Ver {notas.length - VISIBLES} anteriores</span>
                    <span className="hidden group-open:inline">Ocultar anteriores</span>
                  </summary>
                  <ol className="mt-3 space-y-3">
                    {notas.slice(VISIBLES).map((n) => (
                      <Atencion key={n.id} n={n} pdf={pdf(n.id)} />
                    ))}
                  </ol>
                </details>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500">Aún no hay atenciones registradas para {nombre}.</p>
          )}
        </div>
      </div>
    </section>
  );
}

async function DetallePaciente({ params }: { params: PageProps<"/pacientes/[id]">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const sesion = await obtenerSesion();
  const supabase = await createClient();
  const [{ data: p }, { data: ficha }] = await Promise.all([
    supabase.from("pacientes").select("*").eq("id", id).maybeSingle(),
    sesion.esMedico
      ? supabase
          .from("fichas_clinicas")
          .select("diagnosticos, antecedentes, alergias, updated_at")
          .eq("paciente_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!p) notFound();

  const nombre = `${p.nombres} ${p.apellidos}`;
  const agenda = (
    <SeccionAgenda pacienteId={p.id} aceptaRecordatorios={Boolean(p.acepta_recordatorios && p.email)} />
  );

  return (
    <div className="escalonado space-y-3 sm:space-y-4">
      <Link transitionTypes={ATRAS} href="/pacientes" className="inline-block text-sm font-medium text-marca-700">
        ‹ Pacientes
      </Link>

      <CabeceraPaciente p={p} ficha={ficha} esMedico={sesion.esMedico} />
      <AccionesRapidas pacienteId={p.id} esMedico={sesion.esMedico} />

      {sesion.esMedico ? (
        // Computador: la evolución al centro y el resto al costado.
        <div className="space-y-3 sm:space-y-4 @4xl:grid @4xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] @4xl:items-start @4xl:gap-5 @4xl:space-y-0">
          <SeccionEvolucion pacienteId={p.id} nombre={nombre} consultaId={sesion.consulta.id} ficha={ficha} />
          <div className="space-y-3 sm:space-y-4 @4xl:space-y-5">
            {agenda}
            <SeccionResultados pacienteId={p.id} />
            <SeccionRecetas pacienteId={p.id} />
            <Tarjeta titulo="Diagnósticos y antecedentes">
              <FormularioFicha accion={guardarFichaClinica.bind(null, p.id)} ficha={ficha} />
              {ficha?.updated_at && (
                <p className="mt-3 text-xs text-slate-500">Última actualización: {formatearFechaHora(ficha.updated_at)}</p>
              )}
            </Tarjeta>
            <CuentaPaciente pacienteId={p.id} esMedico />
          </div>
        </div>
      ) : (
        <div className="space-y-3 sm:space-y-4 @3xl:max-w-3xl">
          {agenda}
          <CuentaPaciente pacienteId={p.id} esMedico={false} />
        </div>
      )}

      {sesion.esMedico && (
        <div className="flex justify-end pt-2">
          <BotonEliminarPaciente accion={eliminarPaciente.bind(null, p.id)} nombre={nombre} />
        </div>
      )}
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
