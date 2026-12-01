import type { Correo } from "@/lib/recordatorios/plantilla";

export function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Bloque de contenido del correo. El texto se escapa siempre. */
export type Bloque =
  | { tipo: "parrafo"; texto: string }
  | { tipo: "destacado"; titulo: string; texto: string }
  | { tipo: "boton"; texto: string; url: string };

const PIE_PRUEBA = "Agenda Med · versión de prueba.";

/**
 * Arma un correo sencillo (HTML + texto plano) con el mismo estilo del
 * recordatorio de control.
 */
export function armarCorreo({
  asunto,
  encabezado,
  saludo,
  bloques,
  firma,
  pie,
}: {
  asunto: string;
  encabezado: string;
  saludo: string;
  bloques: Bloque[];
  firma?: string;
  pie?: string;
}): Correo {
  const pieCompleto = [pie, PIE_PRUEBA].filter(Boolean).join(" ");

  const texto = [
    saludo,
    "",
    ...bloques.flatMap((b) => {
      if (b.tipo === "parrafo") return [b.texto, ""];
      if (b.tipo === "destacado") return [`${b.titulo}: ${b.texto}`, ""];
      return [`${b.texto}: ${b.url}`, ""];
    }),
    ...(firma ? ["Saludos,", firma, ""] : []),
    "—",
    pieCompleto,
  ].join("\n");

  const p = (contenido: string) =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#14232b;">${contenido}</p>`;

  const cuerpo = bloques
    .map((b) => {
      if (b.tipo === "parrafo") return p(escapar(b.texto));
      if (b.tipo === "destacado") {
        return `<div style="margin:0 0 16px;padding:14px 16px;background:#ecf8f8;border-radius:12px;font-size:15px;line-height:1.5;color:#134b50;"><strong>${escapar(
          b.titulo,
        )}</strong><br>${escapar(b.texto)}</div>`;
      }
      return `<p style="margin:0 0 20px;"><a href="${escapar(
        b.url,
      )}" style="display:inline-block;background:#17737a;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:12px 20px;border-radius:12px;">${escapar(
        b.texto,
      )}</a></p>`;
    })
    .join("\n          ");

  const html = `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapar(asunto)}</title></head>
<body style="margin:0;padding:0;background:#f4f7f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7f8;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr><td style="background:#17737a;padding:20px 24px;color:#ffffff;font-size:18px;font-weight:700;">${escapar(encabezado)}</td></tr>
        <tr><td style="padding:24px;">
          ${p(escapar(saludo))}
          ${cuerpo}
          ${firma ? `<p style="margin:0;font-size:16px;line-height:1.5;color:#14232b;">Saludos,<br><strong>${escapar(firma)}</strong></p>` : ""}
        </td></tr>
        <tr><td style="padding:16px 24px;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.5;color:#64748b;">${escapar(pieCompleto)}</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { asunto, html, texto };
}
