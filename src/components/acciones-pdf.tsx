"use client";

import { useState } from "react";
import { clasesBoton, clasesBotonSecundario } from "@/components/ui";

/**
 * Abre el PDF y, si el teléfono lo permite, lo comparte (WhatsApp, correo, etc.).
 * «alUsar» se llama al ver o compartir (ej. para guardar el documento en el historial).
 */
export function AccionesPdf({
  url,
  nombreArchivo,
  alUsar,
}: {
  url: string;
  nombreArchivo: string;
  alUsar?: () => void;
}) {
  const [estado, setEstado] = useState<"listo" | "preparando" | "error">("listo");

  async function compartir() {
    alUsar?.();
    setEstado("preparando");
    try {
      const respuesta = await fetch(url);
      if (!respuesta.ok) throw new Error("PDF no disponible");
      const archivo = new File([await respuesta.blob()], nombreArchivo, { type: "application/pdf" });
      if (navigator.canShare?.({ files: [archivo] })) {
        await navigator.share({ files: [archivo], title: nombreArchivo });
      } else {
        window.open(url, "_blank", "noopener");
      }
      setEstado("listo");
    } catch (e) {
      // Cancelar el menú de compartir no es un error.
      setEstado(e instanceof DOMException && e.name === "AbortError" ? "listo" : "error");
    }
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <a href={url} target="_blank" rel="noopener" onClick={() => alUsar?.()} className={clasesBoton}>
          Ver PDF
        </a>
        <button type="button" onClick={compartir} disabled={estado === "preparando"} className={clasesBotonSecundario}>
          {estado === "preparando" ? "Preparando…" : "Compartir"}
        </button>
      </div>
      {estado === "error" && <p className="text-sm text-red-600">No se pudo preparar el PDF. Intenta de nuevo.</p>}
    </div>
  );
}
