import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Aviso } from "@/components/ui";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Iniciar sesión" };

const MENSAJES: Record<string, string> = {
  enlace: "El enlace no es válido o ya expiró. Inicia sesión o pide uno nuevo registrándote otra vez.",
};

async function AvisoEnlace({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { error } = await searchParams;
  const mensaje = typeof error === "string" ? MENSAJES[error] : undefined;
  return mensaje ? <Aviso tipo="error">{mensaje}</Aviso> : null;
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
