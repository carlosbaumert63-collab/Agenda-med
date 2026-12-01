import type { ComponentProps, ReactNode } from "react";

export const clasesBoton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-marca-600 px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.97] active:brightness-95 disabled:opacity-60";
export const clasesBotonSecundario =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-superficie px-4 py-2.5 text-[15px] font-semibold text-slate-800 transition hover:bg-slate-50 active:scale-[0.97] active:bg-slate-100 disabled:opacity-60";
export const clasesBotonPeligro =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-superficie px-4 py-2.5 text-[15px] font-semibold text-red-700 transition hover:bg-red-50 active:scale-[0.97] active:bg-red-100 disabled:opacity-60";

const clasesInput =
  "block w-full rounded-xl border border-slate-300 bg-superficie px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100 aria-[invalid=true]:border-red-400 aria-[invalid=true]:ring-red-100";

type BaseCampo = {
  label: string;
  name: string;
  error?: string;
  ayuda?: ReactNode;
};

export function CampoTexto({
  label,
  name,
  error,
  ayuda,
  ...props
}: BaseCampo & Omit<ComponentProps<"input">, "name">) {
  const id = `campo-${name}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
        {props.required && <span className="text-red-600"> *</span>}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={clasesInput}
        {...props}
      />
      {ayuda && !error && <p className="text-sm text-slate-500">{ayuda}</p>}
      {error && (
        <p id={`${id}-error`} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function CampoArea({
  label,
  name,
  error,
  ayuda,
  ...props
}: BaseCampo & Omit<ComponentProps<"textarea">, "name">) {
  const id = `campo-${name}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        rows={3}
        aria-invalid={error ? true : undefined}
        className={clasesInput}
        {...props}
      />
      {ayuda && !error && <p className="text-sm text-slate-500">{ayuda}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function CampoSelect({
  label,
  name,
  error,
  opciones,
  ...props
}: BaseCampo & Omit<ComponentProps<"select">, "name"> & { opciones: { valor: string; texto: string }[] }) {
  const id = `campo-${name}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <select id={id} name={name} aria-invalid={error ? true : undefined} className={clasesInput} {...props}>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function Aviso({ tipo, children }: { tipo: "error" | "ok" | "info"; children: ReactNode }) {
  const estilos = {
    error: "border-red-200 bg-red-50 text-red-800",
    ok: "border-emerald-200 bg-emerald-50 text-emerald-800",
    info: "border-marca-200 bg-marca-50 text-marca-800",
  }[tipo];
  return (
    <div role={tipo === "error" ? "alert" : "status"} className={`aparecer rounded-xl border px-3.5 py-2.5 text-sm ${estilos}`}>
      {children}
    </div>
  );
}

export function Tarjeta({
  titulo,
  accion,
  children,
}: {
  titulo?: ReactNode;
  accion?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-superficie p-3.5 shadow-sm sm:p-5">
      {(titulo || accion) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {titulo && <h2 className="text-base font-semibold text-slate-900">{titulo}</h2>}
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-slate-500" role="status">
      <span className="size-5 animate-spin rounded-full border-2 border-marca-200 border-t-marca-600" />
      {texto}
    </div>
  );
}
