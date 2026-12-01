"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ESTADOS_ACTIVOS, type EstadoCita } from "@/lib/agenda";
import { esFecha, esHora, horaEnChile, horaFin, momentoChile, sumarDias } from "@/lib/fechas";
import { erroresDe, valoresDe, type EstadoFormulario } from "@/lib/formularios";
import { obtenerSesion, obtenerSesionMedico } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";

const ERROR_GENERICO = "No se pudo guardar. Revisa tu conexión e intenta de nuevo.";
const uuid = z.uuid();
const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .optional()
    .transform((v) => (v ? v : null));

const esquemaCita = z.object({
  fecha: z.string().refine(esFecha, "Elige una fecha válida"),
  hora: z.string().refine(esHora, "Elige una hora válida"),
  duracion_min: z.coerce
    .number({ message: "Duración no válida" })
    .int()
    .min(5, "Duración no válida")
    .max(480, "Duración no válida"),
  motivo: textoOpcional(200),
  notas: textoOpcional(2000),
  control_id: z.uuid().optional().or(z.literal("").transform(() => undefined)),
  forzar: z.literal("on").optional(),
});

function minutos(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/** Busca otra cita activa que se cruce con el horario pedido ese día. */
async function buscarChoque(
  supabase: Awaited<ReturnType<typeof createClient>>,
  fecha: string,
  hora: string,
  duracion: number,
  excluirId: string | null,
) {
  let consulta = supabase
    .from("citas")
    .select("id, inicio, duracion_min, paciente:pacientes(nombres, apellidos)")
    .gte("inicio", momentoChile(fecha))
    .lt("inicio", momentoChile(sumarDias(fecha, 1)))
    .in("estado", ESTADOS_ACTIVOS);
  if (excluirId) consulta = consulta.neq("id", excluirId);
  const { data } = await consulta;

  const desde = minutos(hora);
  const hasta = desde + duracion;
  return (data ?? []).find((c) => {
    const inicio = minutos(horaEnChile(c.inicio));
    return inicio < hasta && inicio + c.duracion_min > desde;
  });
}

export async function guardarCita(
  citaId: string | null,
  pacienteId: string,
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await obtenerSesion();
  if (!uuid.safeParse(pacienteId).success || (citaId && !uuid.safeParse(citaId).success)) {
    return { error: ERROR_GENERICO };
  }
  const valores = valoresDe(formData);
  const datos = esquemaCita.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresDe(datos.error), valores };

  const { fecha, hora, duracion_min, motivo, notas, control_id, forzar } = datos.data;
  const supabase = await createClient();

  if (!forzar) {
    const choque = await buscarChoque(supabase, fecha, hora, duracion_min, citaId);
    if (choque) {
      const nombre = choque.paciente ? `${choque.paciente.nombres} ${choque.paciente.apellidos}` : "otro paciente";
      return {
        advertencia: `A esa hora ya hay una cita: ${nombre}, ${horaEnChile(choque.inicio)}–${horaFin(
          choque.inicio,
          choque.duracion_min,
        )}.`,
        valores,
      };
    }
  }

  const cita = { inicio: momentoChile(fecha, hora), duracion_min, motivo, notas };

  if (citaId) {
    const { data, error } = await supabase.from("citas").update(cita).eq("id", citaId).select("id");
    if (error) return { error: ERROR_GENERICO, valores };
    if (!data.length) return { error: "No se encontró la cita." };
  } else {
    const { data, error } = await supabase
      .from("citas")
      .insert({ ...cita, paciente_id: pacienteId })
      .select("id")
      .single();
    if (error) return { error: ERROR_GENERICO, valores };

    if (control_id) {
      const { error: errorControl } = await supabase
        .from("controles")
        .update({ cita_id: data.id })
        .eq("id", control_id)
        .eq("paciente_id", pacienteId);
      if (errorControl) {
        return {
          error: "La cita quedó agendada, pero no se pudo vincular al control. Revisa la ficha del paciente.",
        };
      }
    }
  }

  redirect(`/agenda?vista=dia&dia=${fecha}`);
}

const ESTADOS: EstadoCita[] = ["agendada", "confirmada", "atendida", "no_asistio", "cancelada"];

export async function cambiarEstadoCita(citaId: string, estado: EstadoCita) {
  await obtenerSesion();
  if (!uuid.safeParse(citaId).success || !ESTADOS.includes(estado)) return;
  const supabase = await createClient();
  const { error } = await supabase.from("citas").update({ estado }).eq("id", citaId);
  if (error) throw new Error("No se pudo cambiar el estado de la cita.");
  refresh();
}

export async function eliminarCita(citaId: string, fecha: string) {
  await obtenerSesionMedico();
  if (!uuid.safeParse(citaId).success) return;
  const supabase = await createClient();
  const { error } = await supabase.from("citas").delete().eq("id", citaId);
  if (error) throw new Error("No se pudo eliminar la cita.");
  redirect(esFecha(fecha) ? `/agenda?vista=dia&dia=${fecha}` : "/agenda");
}
