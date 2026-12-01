import { fechaEnChile, formatearDiaMes, formatearFechaLarga, horaEnChile, hoyEnChile } from "@/lib/fechas";

export type DatosRecordatorio = {
  pacienteNombres: string;
  /** Fecha del control (YYYY-MM-DD): aproximada o la de la cita. */
  fechaControl: string;
  /** Inicio de la cita si el control ya tiene hora agendada. */
  citaInicio: string | null;
  examenes: string | null;
  consulta: {
    nombre: string;
    telefono: string | null;
    direccion: string | null;
  };
};

export type Correo = { asunto: string; html: string; texto: string };

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function primerNombre(nombres: string): string {
  return nombres.trim().split(/\s+/)[0] ?? nombres;
}

/** Arma el correo de recordatorio de control (asunto, HTML y texto plano). */
export function componerRecordatorio(d: DatosRecordatorio, hoy: string = hoyEnChile()): Correo {
  const nombre = primerNombre(d.pacienteNombres);
  const consulta = d.consulta.nombre;

  let asunto: string;
  let parrafoFecha: string;
  if (d.citaInicio) {
    const fecha = formatearFechaLarga(fechaEnChile(d.citaInicio), hoy);
    const hora = horaEnChile(d.citaInicio);
    asunto = `Recordatorio: tu control el ${fecha.charAt(0).toLowerCase()}${fecha.slice(1)} a las ${hora}`;
    parrafoFecha = `Te recordamos tu control en ${consulta} el ${fecha.charAt(0).toLowerCase()}${fecha.slice(1)} a las ${hora} horas.`;
  } else {
    asunto = `Recordatorio: se acerca tu control en ${consulta}`;
    parrafoFecha = `Se acerca la fecha de tu próximo control en ${consulta} (aproximadamente el ${formatearDiaMes(
      d.fechaControl,
      hoy,
    )}). Si aún no tienes hora, comunícate con nosotros para reservarla.`;
  }

  const examenes = d.examenes?.trim() || null;
  const parrafoExamenes = examenes
    ? `Antes del control, hazte estos exámenes y trae los resultados: ${examenes}.`
    : null;
  const contacto = [d.consulta.direccion, d.consulta.telefono ? `Teléfono: ${d.consulta.telefono}` : null]
    .filter(Boolean)
    .join(" · ");
  const pie =
    "Recibes este correo porque autorizaste recordatorios de tus controles. Si no deseas recibirlos, responde a este correo.";

  const texto = [
    `Hola ${nombre}:`,
    "",
    parrafoFecha,
    ...(parrafoExamenes ? ["", parrafoExamenes] : []),
    "",
    "Saludos,",
    consulta,
    ...(contacto ? [contacto] : []),
    "",
    "—",
    pie,
  ].join("\n");

  const p = (contenido: string, estilo = "") =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#14232b;${estilo}">${contenido}</p>`;

  const html = `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapar(asunto)}</title></head>
<body style="margin:0;padding:0;background:#f4f7f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7f8;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr><td style="background:#17737a;padding:20px 24px;color:#ffffff;font-size:18px;font-weight:700;">${escapar(consulta)}</td></tr>
        <tr><td style="padding:24px;">
          ${p(`Hola ${escapar(nombre)}:`)}
          ${p(escapar(parrafoFecha))}
          ${
            parrafoExamenes
              ? `<div style="margin:0 0 16px;padding:14px 16px;background:#ecf8f8;border-radius:12px;font-size:15px;line-height:1.5;color:#134b50;"><strong>Exámenes para traer:</strong><br>${escapar(
                  examenes!,
                )}</div>`
              : ""
          }
          ${p(`Saludos,<br><strong>${escapar(consulta)}</strong>${contacto ? `<br><span style="color:#475569;font-size:14px;">${escapar(contacto)}</span>` : ""}`, "margin-bottom:0;")}
        </td></tr>
        <tr><td style="padding:16px 24px;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.5;color:#64748b;">${escapar(pie)}</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { asunto, html, texto };
}
