import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { z } from "zod";
import { Cargando, Tarjeta, clasesBotonSecundario } from "@/components/ui";
import { calcularEdad, formatearFecha, formatearFechaHora } from "@/lib/fechas";
import { formatearRut } from "@/lib/rut";
import { obtenerSesion } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { agregarNota, eliminarPaciente, guardarFichaClinica } from "../actions";
import { BotonEliminarPaciente, FormularioFicha, FormularioNota } from "./formularios-clinicos";
import { SeccionAgenda } from "./seccion-agenda";
import { CuentaPaciente } from "./cuenta-paciente";
import { SeccionRecetas } from "./seccion-recetas";
import { SeccionResultados } from "./seccion-resultados";
import { ADELANTE, ATRAS, TransicionPagina } from "@/components/transicion";

export const metadata: Metadata = { title: "Paciente" };

const SEXO: Record<string, string> = { F: "Femenino", M: "Masculino", X: "Otro" };

function Dato({ etiqueta, children, ancho = false }: { etiqueta: string; children: ReactNode; ancho?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 py-2.5 sm:block sm:py-0 ${ancho ? "sm:col-span-2" : ""}`}>
      <dt className="text-sm text-slate-500">{etiqueta}</dt>
      <dd className="text-right font-medium text-slate-900 sm:mt-0.5 sm:text-left">{children || "—"}</dd>
    </div>
  );
}

async function SeccionClinica({ pacienteId, nombre }: { pacienteId: string; nombre: string }) {
  const supabase = await createClient();
  const [{ data: ficha }, { data: notas }] = await Promise.all([
    supabase
      .from("fichas_clinicas")
      .select("diagnosticos, antecedentes, alergias, updated_at")
      .eq("paciente_id", pacienteId)
      .maybeSingle(),
    supabase
      .from("notas_clinicas")
      .select("id, fecha, contenido, created_at")
      .eq("paciente_id", pacienteId)
      .order("fecha", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <>
      <Tarjeta
        titulo="Ficha clínica"
        accion={
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            Solo médico
          </span>
        }
      >
        <FormularioFicha accion={guardarFichaClinica.bind(null, pacienteId)} ficha={ficha} />
        {ficha?.updated_at && (
          <p className="mt-3 text-xs text-slate-500">Última actualización: {formatearFechaHora(ficha.updated_at)}</p>
        )}
      </Tarjeta>

      <Tarjeta titulo="Notas de consulta">
        <FormularioNota accion={agregarNota.bind(null, pacienteId)} />
        {notas && notas.length > 0 ? (
          <ol className="mt-5 space-y-3 border-t border-slate-100 pt-5">
            {notas.map((n) => (
              <li key={n.id} className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-marca-700">
                  {formatearFecha(n.fecha)}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-slate-800">{n.contenido}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm text-slate-500">Aún no hay notas para {nombre}.</p>
        )}
      </Tarjeta>
    </>
  );
}

async function DetallePaciente({ params }: { params: PageProps<"/pacientes/[id]">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const sesion = await obtenerSesion();
  const supabase = await createClient();
  const { data: p } = await supabase.from("pacientes").select("*").eq("id", id).maybeSingle();
  if (!p) notFound();

  const nombre = `${p.nombres} ${p.apellidos}`;

  return (
    <div className="escalonado space-y-3 sm:space-y-4">
      <div>
        <Link transitionTypes={ATRAS} href="/pacientes" className="text-sm font-medium text-marca-700">
          ‹ Pacientes
        </Link>
        <div className="mt-1 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{nombre}</h1>
            <p className="text-slate-500">
              {formatearRut(p.rut)}
              {p.fecha_nacimiento && ` · ${calcularEdad(p.fecha_nacimiento)} años`}
            </p>
          </div>
          <Link transitionTypes={ADELANTE} href={`/pacientes/${p.id}/editar`} className={`${clasesBotonSecundario} shrink-0 py-2`}>
            Editar
          </Link>
        </div>
      </div>

      {/* En computador: datos y agenda a la izquierda; lo clínico a la derecha. */}
      <div
        className={
          sesion.esMedico
            ? "space-y-3 sm:space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5 lg:space-y-0"
            : "space-y-3 sm:space-y-4 lg:max-w-3xl"
        }
      >
      <div className="space-y-3 sm:space-y-4 lg:space-y-5">
      <Tarjeta titulo="Datos del paciente">
        <dl className="divide-y divide-slate-100 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-4 sm:divide-y-0">
          <Dato etiqueta="Fecha de nacimiento">{p.fecha_nacimiento && formatearFecha(p.fecha_nacimiento)}</Dato>
          <Dato etiqueta="Sexo">{p.sexo && SEXO[p.sexo]}</Dato>
          <Dato etiqueta="Previsión">{p.prevision}</Dato>
          <Dato etiqueta="Teléfono">
            {p.telefono && (
              <a href={`tel:${p.telefono.replace(/\s/g, "")}`} className="text-marca-700 underline-offset-2 hover:underline">
                {p.telefono}
              </a>
            )}
          </Dato>
          <Dato etiqueta="Dirección">{[p.direccion, p.comuna].filter(Boolean).join(", ")}</Dato>
          <Dato etiqueta="Correo" ancho>
            {p.email && (
              <a href={`mailto:${p.email}`} className="break-all text-marca-700 underline-offset-2 hover:underline">
                {p.email}
              </a>
            )}
          </Dato>
        </dl>
      </Tarjeta>

      <CuentaPaciente pacienteId={p.id} esMedico={sesion.esMedico} />

      <SeccionAgenda pacienteId={p.id} aceptaRecordatorios={Boolean(p.acepta_recordatorios && p.email)} />

      <Tarjeta titulo="Recordatorios por correo">
        {p.acepta_recordatorios && p.consentimiento_at ? (
          <p className="flex items-start gap-2 text-sm text-slate-700">
            <span className="mt-0.5 size-2.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
            <span>
              Acepta recibir recordatorios en <strong className="break-all">{p.email}</strong>. Consentimiento
              registrado el {formatearFechaHora(p.consentimiento_at)}
            </span>
          </p>
        ) : (
          <p className="flex items-start gap-2 text-sm text-slate-700">
            <span className="mt-0.5 size-2.5 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />
            <span>
              No recibirá recordatorios.{" "}
              <Link transitionTypes={ADELANTE} href={`/pacientes/${p.id}/editar`} className="font-medium text-marca-700 underline-offset-2 hover:underline">
                Registrar su consentimiento
              </Link>
            </span>
          </p>
        )}
      </Tarjeta>

      {sesion.esMedico && <SeccionRecetas pacienteId={p.id} />}
      </div>

      {sesion.esMedico && (
        <div className="space-y-3 sm:space-y-4 lg:space-y-5">
          <SeccionResultados pacienteId={p.id} />
          <SeccionClinica pacienteId={p.id} nombre={nombre} />
        </div>
      )}
      </div>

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
