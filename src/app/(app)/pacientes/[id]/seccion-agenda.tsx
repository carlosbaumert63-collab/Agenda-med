import Link from "next/link";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { Tarjeta, clasesBoton, clasesBotonSecundario } from "@/components/ui";
import { ESTADOS_CITA } from "@/lib/agenda";
import {
  diasEntre,
  fechaEnChile,
  formatearFecha,
  formatearFechaHora,
  formatearFechaLarga,
  horaEnChile,
  hoyEnChile,
} from "@/lib/fechas";
import { createClient } from "@/lib/supabase/server";
import { cancelarControl, guardarControl } from "../../controles/actions";
import { FormularioControl } from "../../controles/formulario-control";
import { ADELANTE } from "@/components/transicion";

function cuandoFalta(fecha: string, hoy: string) {
  const dias = diasEntre(hoy, fecha);
  if (dias === 0) return "hoy";
  if (dias === 1) return "mañana";
  if (dias > 1) return dias < 60 ? `en ${dias} días` : `en ${Math.round(dias / 30)} meses`;
  return dias === -1 ? "atrasado hace 1 día" : `atrasado hace ${-dias} días`;
}

export async function SeccionAgenda({
  pacienteId,
  aceptaRecordatorios,
}: {
  pacienteId: string;
  aceptaRecordatorios: boolean;
}) {
  const supabase = await createClient();
  const hoy = hoyEnChile();
  const [{ data: control }, { data: citas }] = await Promise.all([
    supabase
      .from("controles")
      .select("id, fecha_objetivo, examenes, dias_aviso, estado, cita:citas(id, inicio)")
      .eq("paciente_id", pacienteId)
      .in("estado", ["pendiente", "agendado"])
      .maybeSingle(),
    supabase
      .from("citas")
      .select("id, inicio, motivo, estado")
      .eq("paciente_id", pacienteId)
      .order("inicio", { ascending: false })
      .limit(10),
  ]);

  const { data: ultimoAviso } = control
    ? await supabase
        .from("recordatorios")
        .select("created_at, estado, email")
        .eq("control_id", control.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  const agendado = control?.estado === "agendado" && control.cita;
  const atrasado = control && !agendado && control.fecha_objetivo < hoy;
  const fechaParaAgendar = control && control.fecha_objetivo > hoy ? control.fecha_objetivo : hoy;

  return (
    <>
      <section id="proximo-control" className="scroll-mt-20">
        <Tarjeta titulo="Próximo control">
          {control ? (
            <div className="space-y-4">
              <div className={`rounded-xl p-3.5 ${atrasado ? "bg-red-50" : "bg-marca-50"}`}>
                {agendado && control.cita ? (
                  <Link transitionTypes={ADELANTE} href={`/agenda/${control.cita.id}`} className="block">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-marca-700">
                      Hora agendada · {cuandoFalta(fechaEnChile(control.cita.inicio), hoy)}
                    </span>
                    <span className="mt-0.5 block font-semibold text-slate-900">
                      {formatearFechaLarga(fechaEnChile(control.cita.inicio), hoy)}, {horaEnChile(control.cita.inicio)}
                    </span>
                  </Link>
                ) : (
                  <>
                    <span
                      className={`block text-xs font-semibold uppercase tracking-wide ${
                        atrasado ? "text-red-700" : "text-marca-700"
                      }`}
                    >
                      Sin hora agendada · {cuandoFalta(control.fecha_objetivo, hoy)}
                    </span>
                    <span className="mt-0.5 block font-semibold text-slate-900">
                      Aprox. {formatearFecha(control.fecha_objetivo)}
                    </span>
                  </>
                )}
                {control.examenes && <p className="mt-2 text-sm text-slate-700">Exámenes: {control.examenes}</p>}
                <p className="mt-2 text-sm text-slate-600">
                  {aceptaRecordatorios
                    ? `Recordatorio por correo ${control.dias_aviso} ${control.dias_aviso === 1 ? "día" : "días"} antes.`
                    : "No recibirá recordatorio por correo: falta su consentimiento o correo."}
                  {ultimoAviso &&
                    (ultimoAviso.estado === "enviado"
                      ? ` Enviado el ${formatearFechaHora(ultimoAviso.created_at)} a ${ultimoAviso.email}.`
                      : ` El último intento de envío falló (${formatearFechaHora(ultimoAviso.created_at)}).`)}
                </p>
              </div>

              {!agendado && (
                <Link transitionTypes={ADELANTE}
                  href={`/agenda/nueva?paciente=${pacienteId}&control=${control.id}&fecha=${fechaParaAgendar}`}
                  className={`${clasesBoton} w-full`}
                >
                  Agendar hora para el control
                </Link>
              )}

              <details className="group rounded-xl border border-slate-200">
                <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-3 text-sm font-semibold text-slate-800">
                  Editar control
                  <span className="text-slate-400 transition group-open:rotate-90" aria-hidden="true">
                    ›
                  </span>
                </summary>
                <div className="border-t border-slate-100 p-3.5">
                  <FormularioControl
                    accion={guardarControl.bind(null, pacienteId, control.id)}
                    hoy={hoy}
                    inicial={{
                      fecha_objetivo: control.fecha_objetivo,
                      examenes: control.examenes ?? "",
                      dias_aviso: control.dias_aviso,
                    }}
                    fechaFijadaPorCita={Boolean(agendado)}
                    textoBoton="Guardar cambios"
                  />
                  <div className="mt-3 flex justify-end border-t border-slate-100 pt-3">
                    <BotonConfirmar
                      accion={cancelarControl.bind(null, control.id)}
                      pregunta="¿Quitar este control? Ya no aparecerá en la lista de controles ni se enviará el recordatorio."
                    >
                      Quitar control
                    </BotonConfirmar>
                  </div>
                </div>
              </details>
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-slate-600">
                Indica cuándo debe volver. El control queda en la lista de «Controles» hasta que se le agende hora.
              </p>
              <FormularioControl
                accion={guardarControl.bind(null, pacienteId, null)}
                hoy={hoy}
                textoBoton="Guardar control"
              />
            </>
          )}
        </Tarjeta>
      </section>

      <Tarjeta
        titulo="Citas"
        accion={
          <Link transitionTypes={ADELANTE} href={`/agenda/nueva?paciente=${pacienteId}`} className={`${clasesBotonSecundario} py-1.5 text-sm`}>
            + Agendar
          </Link>
        }
      >
        {citas?.length ? (
          <ul className="-mx-1 divide-y divide-slate-100">
            {citas.map((c) => {
              const estado = ESTADOS_CITA[c.estado];
              const fecha = fechaEnChile(c.inicio);
              return (
                <li key={c.id}>
                  <Link transitionTypes={ADELANTE}
                    href={`/agenda/${c.id}`}
                    className="flex items-center gap-3 rounded-lg px-1 py-2.5 hover:bg-slate-50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">
                        {formatearFecha(fecha)}, {horaEnChile(c.inicio)}
                        {fecha >= hoy && <span className="ml-1.5 font-normal text-marca-700">· próxima</span>}
                      </span>
                      {c.motivo && <span className="block truncate text-sm text-slate-500">{c.motivo}</span>}
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${estado.clases}`}>
                      {estado.texto}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">Aún no tiene citas.</p>
        )}
      </Tarjeta>
    </>
  );
}
