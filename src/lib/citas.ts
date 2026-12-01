import "server-only";
import { ESTADOS_ACTIVOS } from "@/lib/agenda";
import { horaEnChile, momentoChile, sumarDias } from "@/lib/fechas";
import type { createClient } from "@/lib/supabase/server";

function minutos(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/** Busca otra cita activa que se cruce con el horario pedido ese día. */
export async function buscarChoque(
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

