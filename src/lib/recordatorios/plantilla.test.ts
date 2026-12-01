import { describe, expect, it } from "vitest";
import { componerRecordatorio } from "./plantilla";

const consulta = { nombre: "Reumatología Dr. Baumert", telefono: "+56 2 2345 6789", direccion: "Av. Apoquindo 1234" };

describe("correo de recordatorio", () => {
  it("con hora agendada indica día y hora de Chile", () => {
    const c = componerRecordatorio(
      {
        pacienteNombres: "Ana María",
        fechaControl: "2027-03-02",
        citaInicio: "2027-03-02T13:00:00Z", // 10:00 en Chile (verano)
        examenes: "Hemograma, VHS",
        consulta,
      },
      "2026-12-01",
    );
    expect(c.asunto).toBe("Recordatorio: tu control el martes, 2 de marzo de 2027 a las 10:00");
    expect(c.texto).toContain("Hola Ana:");
    expect(c.texto).toContain("a las 10:00 horas");
    expect(c.texto).toContain("Hemograma, VHS");
    expect(c.texto).toContain("Teléfono: +56 2 2345 6789");
    expect(c.html).toContain("Exámenes para traer");
  });

  it("sin hora agendada pide reservar y usa la fecha aproximada", () => {
    const c = componerRecordatorio(
      { pacienteNombres: "Jorge", fechaControl: "2026-12-10", citaInicio: null, examenes: null, consulta },
      "2026-12-03",
    );
    expect(c.asunto).toBe("Recordatorio: se acerca tu control en Reumatología Dr. Baumert");
    expect(c.texto).toContain("aproximadamente el 10 de diciembre)");
    expect(c.texto).toContain("reservarla");
    expect(c.html).not.toContain("Exámenes para traer");
  });

  it("escapa el HTML de los datos ingresados", () => {
    const c = componerRecordatorio(
      {
        pacienteNombres: "<script>x</script>",
        fechaControl: "2026-12-10",
        citaInicio: null,
        examenes: "<b>PCR</b>",
        consulta: { nombre: "A & B", telefono: null, direccion: null },
      },
      "2026-12-03",
    );
    expect(c.html).not.toContain("<script>x");
    expect(c.html).toContain("&lt;b&gt;PCR&lt;/b&gt;");
    expect(c.html).toContain("A &amp; B");
  });
});
