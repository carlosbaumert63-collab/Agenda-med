import { describe, expect, it } from "vitest";
import { correoRecordatorioCita } from "./cita";

const base = {
  pacienteNombres: "Ana María",
  inicio: "2026-12-03T13:30:00Z", // 10:30 en Chile (verano, UTC-3)
  consulta: { nombre: "Reumatología Prueba", telefono: "+56 2 2345 6789", direccion: "Av. Providencia 1234" },
};

describe("recordatorio de cita", () => {
  it("dice «mañana», la hora y trae el botón para confirmar", () => {
    const c = correoRecordatorioCita({ ...base, urlConfirmar: "https://agenda-med.vercel.app/confirmar/abc" }, "2026-12-02");
    expect(c.asunto).toBe("Recordatorio: tu hora mañana a las 10:30");
    expect(c.texto).toContain("Hola Ana:");
    expect(c.texto).toContain("mañana, jueves, 3 de diciembre a las 10:30");
    expect(c.texto).toContain("Confirmar asistencia: https://agenda-med.vercel.app/confirmar/abc");
    expect(c.texto).toContain("avísanos al +56 2 2345 6789");
    expect(c.html).toContain("Av. Providencia 1234");
  });

  it("sin botón si la cita ya está confirmada, y escapa el HTML", () => {
    const c = correoRecordatorioCita(
      { ...base, consulta: { ...base.consulta, nombre: "Consulta <b>X</b>" }, urlConfirmar: null },
      "2026-12-02",
    );
    expect(c.texto).not.toContain("Confirmar asistencia");
    expect(c.html).not.toContain("<b>X</b>");
    expect(c.html).toContain("&lt;b&gt;X&lt;/b&gt;");
  });
});
