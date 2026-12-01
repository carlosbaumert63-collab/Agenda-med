import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando } from "@/components/ui";
import { FormularioRegistro } from "./formulario-registro";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function PaginaRegistro() {
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-slate-900">Crear cuenta</h2>
      <Suspense fallback={<Cargando />}>
        <FormularioRegistro />
      </Suspense>
      <p className="text-center text-sm text-slate-600">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-semibold text-marca-700 underline-offset-2 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </div>
  );
}
