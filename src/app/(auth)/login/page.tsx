import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Aviso } from "@/components/ui";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Iniciar sesión" };

const ERRORES: Record<string, string> = {
  enlace: "El enlace no es válido o ya expiró. Inicia sesión o pide uno nuevo registrándote otra vez.",
};

const AVISOS: Record<string, string> = {
  confirmado: "¡Listo! Tu correo quedó confirmado. Ahora inicia sesión con tu correo y contraseña.",
};

async function AvisoEnlace({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { error, aviso } = await searchParams;
  const mensajeError = typeof error === "string" ? ERRORES[error] : undefined;
  if (mensajeError) return <Aviso tipo="error">{mensajeError}</Aviso>;
  const mensajeAviso = typeof aviso === "string" ? AVISOS[aviso] : undefined;
  return mensajeAviso ? <Aviso tipo="ok">{mensajeAviso}</Aviso> : null;
}

export default function PaginaLogin({ searchParams }: PageProps<"/login">) {
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-slate-900">Iniciar sesión</h2>
      <Suspense>
        <AvisoEnlace searchParams={searchParams} />
      </Suspense>
      <FormularioLogin />
      <p className="text-center text-sm text-slate-600">
        ¿No tienes cuenta?{" "}
        <Link href="/registro" className="font-semibold text-marca-700 underline-offset-2 hover:underline">
          Regístrate
        </Link>
      </p>
    </div>
  );
}
