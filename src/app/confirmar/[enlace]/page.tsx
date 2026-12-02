import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AvisoPrueba } from "@/components/aviso-prueba";
import { BotonEnviar } from "@/components/boton-enviar";
import { Logo } from "@/components/logo";
import { Cargando } from "@/components/ui";
import { fechaEnChile, formatearFechaLarga, horaEnChile, horaFin, hoyEnChile } from "@/lib/fechas";
import { createClient } from "@/lib/supabase/server";
import { confirmarAsistencia } from "./actions";
import { esEnlaceValido } from "./enlace";

export const metadata: Metadata = { title: "Confirmar hora" };

function Marco({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <section className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm">
      <div className="flex items-center gap-3 bg-marca-600 px-5 py-4 text-white">
        <Logo className="size-8 shrink-0 rounded-lg ring-1 ring-white/30" />
        <p className="font-semibold">{titulo ?? "Agenda Med"}</p>
      </div>
      <div className="space-y-4 p-5">{children}</div>
    </section>
  );
}

function Icono({ ok }: { ok: boolean }) {
  return (
    <span
      className={`flex size-12 items-center justify-center rounded-full ${ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="size-6">
        {ok ? (
          <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M12 8v5M12 16.5h.01M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    </span>
  );
}

async function Confirmacion({ params }: { params: PageProps<"/confirmar/[enlace]">["params"] }) {
  const { enlace } = await params;
  const supabase = await createClient();
  const { data } = esEnlaceValido(enlace)
    ? await supabase.rpc("ver_confirmacion_cita", { p_enlace: enlace })
    : { data: null };
  const cita = data?.[0];

  if (!cita) {
    return (
      <Marco>
        <Icono ok={false} />
        <h1 className="text-xl font-bold text-slate-900">Este enlace ya no sirve</h1>
        <p className="text-slate-600">
          Puede que la hora haya cambiado o que ya haya pasado. Si necesitas confirmar o cambiar tu hora, comunícate con
          la consulta.
        </p>
      </Marco>
    );
  }

  const hoy = hoyEnChile();
  const fecha = formatearFechaLarga(fechaEnChile(cita.inicio), hoy);
  const hora = `${horaEnChile(cita.inicio)} a ${horaFin(cita.inicio, cita.duracion_min)}`;
  const detalle = (
    <dl className="space-y-2 rounded-xl bg-slate-50 p-4 text-[15px]">
      <div>
        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Día</dt>
        <dd className="font-semibold text-slate-900">{fecha}</dd>
      </div>
      <div>
        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Hora</dt>
        <dd className="font-semibold text-slate-900">{hora}</dd>
      </div>
      {cita.consulta_direccion && (
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Dirección</dt>
          <dd className="text-slate-900">{cita.consulta_direccion}</dd>
        </div>
      )}
    </dl>
  );
  const llamar = cita.consulta_telefono && (
    <p className="text-sm text-slate-600">
      ¿No puedes ir? Avísanos al{" "}
      <a
        href={`tel:${cita.consulta_telefono.replace(/\s/g, "")}`}
        className="font-semibold text-marca-700 underline-offset-2 hover:underline"
      >
        {cita.consulta_telefono}
      </a>{" "}
      para darle la hora a otro paciente.
    </p>
  );

  if (cita.estado === "confirmada") {
    return (
      <Marco titulo={cita.consulta_nombre}>
        <Icono ok />
        <h1 className="text-xl font-bold text-slate-900">¡Listo, {cita.paciente_nombre}! Tu hora está confirmada</h1>
        {detalle}
        {llamar}
      </Marco>
    );
  }

  if (cita.estado !== "agendada") {
    return (
      <Marco titulo={cita.consulta_nombre}>
        <Icono ok={false} />
        <h1 className="text-xl font-bold text-slate-900">Esta hora ya no está vigente</h1>
        <p className="text-slate-600">
          La consulta la marcó como {cita.estado === "cancelada" ? "cancelada" : "cerrada"}. Si necesitas una hora nueva,
          comunícate con la consulta.
        </p>
        {llamar}
      </Marco>
    );
  }

  return (
    <Marco titulo={cita.consulta_nombre}>
      <h1 className="text-xl font-bold text-slate-900">Hola, {cita.paciente_nombre}: ¿confirmas tu hora?</h1>
      {detalle}
      <form action={confirmarAsistencia.bind(null, enlace)}>
        <BotonEnviar enviando="Confirmando…" className="inline-flex w-full items-center justify-center rounded-xl bg-marca-600 px-4 py-3 text-base font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60">
          Sí, confirmo mi asistencia
        </BotonEnviar>
      </form>
      {llamar}
    </Marco>
  );
}

export default function PaginaConfirmar({ params }: PageProps<"/confirmar/[enlace]">) {
  return (
    <div className="min-h-dvh pt-[env(safe-area-inset-top)]">
      <AvisoPrueba />
      <main className="flex justify-center px-4 py-10">
        <Suspense fallback={<Cargando />}>
          <Confirmacion params={params} />
        </Suspense>
      </main>
    </div>
  );
}
