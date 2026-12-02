import { describe, expect, it } from "vitest";
import { PLANTILLAS_CERTIFICADO, faltaCompletar } from "./certificados";

const datos = { nombre: "Ana María Pérez Soto", rut: "12.345.678-5", fecha: "2 de diciembre de 2026" };

describe("certificados", () => {
  it("cada plantilla (salvo la libre) nombra al paciente, su RUT y termina con el cierre", () => {
    for (const p of PLANTILLAS_CERTIFICADO.filter((p) => p.id !== "libre")) {
      const t = p.texto(datos);
      expect(t).toContain("Ana María Pérez Soto");
      expect(t).toContain("12.345.678-5");
      expect(t).toMatch(/para los fines que estime conveniente\.$/);
    }
  });

  it("detecta espacios sin completar", () => {
    expect(faltaCompletar(PLANTILLAS_CERTIFICADO[1].texto(datos))).toBe(true);
    expect(faltaCompletar("Requiere reposo por 3 días.")).toBe(false);
  });
});
