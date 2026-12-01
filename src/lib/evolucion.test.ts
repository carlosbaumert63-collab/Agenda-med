import { describe, expect, it } from "vitest";
import { limpiarExamen, plantillaEfectiva, sugerenciasDiagnostico } from "./evolucion";

describe("evolución", () => {
  it("usa la plantilla guardada; si nunca se guardó, la sugerida; vacía = sin plantilla", () => {
    expect(plantillaEfectiva("PA: ", "Reumatología")).toBe("PA: ");
    expect(plantillaEfectiva(null, "Reumatología")).toContain("NAD 28");
    expect(plantillaEfectiva(null, "Cardiología")).toBe("");
    expect(plantillaEfectiva("", "Reumatología")).toBe("");
  });

  it("no guarda el examen físico si quedó igual que la plantilla", () => {
    const plantilla = "NAD: \nNAT: ";
    expect(limpiarExamen("NAD: \nNAT: ", plantilla)).toBeNull();
    expect(limpiarExamen("NAD:\r\nNAT:   ", plantilla)).toBeNull();
    expect(limpiarExamen("NAD: 4\nNAT: 2", plantilla)).toBe("NAD: 4\nNAT: 2");
    expect(limpiarExamen("   ", plantilla)).toBeNull();
  });

  it("sugiere primero los diagnósticos del paciente, sin repetir", () => {
    const lista = sugerenciasDiagnostico(["Artritis reumatoide seropositiva\nHipotiroidismo.", "gota"]);
    expect(lista.slice(0, 3)).toEqual(["Artritis reumatoide seropositiva", "Hipotiroidismo", "gota"]);
    expect(lista.filter((d) => d.toLowerCase() === "gota")).toHaveLength(1);
    expect(lista).toContain("Artrosis");
  });
});
