import { describe, expect, it } from "vitest";
import { correoNuevaSolicitud, correoSolicitudAceptada, correoSolicitudRechazada } from "./solicitudes";

describe("correos de solicitudes de hora", () => {
  it("aviso al médico con motivo, preferencia y enlace", () => {
    const c = correoNuevaSolicitud({
      consultaNombre: "Reumatología Dr. Baumert",
      pacienteNombre: "Ana Pérez",
      motivo: "Dolor de rodillas",
      dias: ["lun", "mie"],
      franja: "manana",
      comentario: "Puedo después de las 10",
      url: "https://agenda-med.vercel.app/solicitudes/abc",
    });
    expect(c.asunto).toBe("Nueva solicitud de hora: Ana Pérez");
    expect(c.texto).toContain("Motivo: Dolor de rodillas");
    expect(c.texto).toContain("Le acomoda: Lunes o miércoles, en la mañana");
    expect(c.texto).toContain("versión de prueba");
    expect(c.html).toContain('href="https://agenda-med.vercel.app/solicitudes/abc"');
  });

  it("hora confirmada con fecha y hora de Chile", () => {
    const c = correoSolicitudAceptada(
      {
        pacienteNombres: "Ana María",
        medicoNombre: "Dr. Carlos Baumert",
        consultaNombre: "Reumatología Dr. Baumert",
        inicio: "2026-12-09T13:30:00Z", // 10:30 en Chile (verano)
        direccion: "Av. Apoquindo 1234",
        telefono: "+56 2 2345 6789",
        mensaje: null,
        url: "https://agenda-med.vercel.app/portal/horas",
      },
      "2026-12-01",
    );
    expect(c.asunto).toBe("Hora confirmada: miércoles, 9 de diciembre a las 10:30");
    expect(c.texto).toContain("Hola Ana:");
    expect(c.texto).toContain("Dónde: Av. Apoquindo 1234 · Teléfono: +56 2 2345 6789");
    expect(c.texto).not.toContain("Mensaje de la consulta");
  });

  it("solicitud rechazada con mensaje escapado en HTML", () => {
    const c = correoSolicitudRechazada({
      pacienteNombres: "Ana",
      medicoNombre: "Dr. Baumert",
      consultaNombre: "Consulta <Baumert>",
      mensaje: "Agenda llena hasta enero",
      url: "https://agenda-med.vercel.app/portal",
    });
    expect(c.texto).toContain("Mensaje de la consulta: Agenda llena hasta enero");
    expect(c.html).toContain("Consulta &lt;Baumert&gt;");
    expect(c.html).not.toContain("<Baumert>");
  });
});
