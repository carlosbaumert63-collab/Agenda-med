import { BotonEnviar } from "@/components/boton-enviar";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { Tarjeta } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { desvincularCuenta, vincularCuenta } from "../actions";

/**
 * Estado de la cuenta del paciente en Agenda Med (portal). Si la cuenta tiene
 * el mismo RUT y correo se une sola; si solo calza el RUT, el médico decide.
 */
export async function CuentaPaciente({ pacienteId, esMedico }: { pacienteId: string; esMedico: boolean }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("estado_cuenta_ficha", { p_paciente: pacienteId });
  const estado = data?.[0];
  if (!estado?.hay_cuenta) return null;

  return (
    <Tarjeta titulo="Cuenta en Agenda Med">
      {estado.vinculada ? (
        <div className="flex items-start gap-3">
          <span className="mt-1 size-2.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
          <div className="min-w-0 flex-1 text-sm text-slate-700">
            <p>
              <span className="font-semibold text-slate-900">Vinculada</span> a la cuenta {estado.email_cuenta}. En su
              portal ve sus horas y su próximo control con los exámenes (nunca la ficha clínica ni las notas).
            </p>
            {esMedico && (
              <div className="mt-2">
                <BotonConfirmar
                  accion={desvincularCuenta.bind(null, pacienteId)}
                  pregunta="¿Desvincular esta cuenta? El paciente dejará de ver sus horas y controles de tu consulta en su portal."
                >
                  Desvincular
                </BotonConfirmar>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-sm text-slate-700">
          <p className="flex items-start gap-2">
            <span className="mt-1 size-2.5 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />
            <span>
              Hay una cuenta con este RUT ({estado.email_cuenta}), pero su correo no coincide con el de la ficha. Si es
              tu paciente, vincúlala para que vea sus horas y su próximo control.
            </span>
          </p>
          {esMedico && (
            <form action={vincularCuenta.bind(null, pacienteId)}>
              <BotonEnviar
                enviando="Vinculando…"
                className="rounded-lg bg-marca-50 px-3 py-2 text-sm font-semibold text-marca-700 hover:bg-marca-100 disabled:opacity-60"
              >
                Vincular cuenta
              </BotonEnviar>
            </form>
          )}
        </div>
      )}
    </Tarjeta>
  );
}
