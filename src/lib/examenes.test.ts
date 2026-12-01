import { describe, expect, it } from "vitest";
import { listaDeExamenes } from "./examenes";

describe("lista de exámenes", () => {
  it("separa por coma, punto y coma o línea y pone mayúscula inicial", () => {
    expect(listaDeExamenes("Hemograma, perfil hepático; creatinina.\n\nVHS")).toEqual([
      "Hemograma",
      "Perfil hepático",
      "Creatinina",
      "VHS",
    ]);
    expect(listaDeExamenes(null)).toEqual([]);
  });
});

import { formatearValor, leerValor, marcasEje } from "./examenes";

describe("valores de exámenes", () => {
  it("lee números con coma, punto o miles", () => {
    expect(leerValor("12,5")).toBe(12.5);
    expect(leerValor("12.5")).toBe(12.5);
    expect(leerValor("150.000")).toBe(150000);
    expect(leerValor("7.800,5")).toBe(7800.5);
    expect(leerValor("abc")).toBeNull();
    expect(leerValor("")).toBeNull();
  });
  it("formatea a la chilena", () => {
    expect(formatearValor(12.5)).toBe("12,5");
    expect(formatearValor(150000)).toBe("150.000");
  });
  it("arma marcas de eje redondas que cubren el rango", () => {
    const m = marcasEje(11.2, 13.9);
    expect(m[0]).toBeLessThanOrEqual(11.2);
    expect(m[m.length - 1]).toBeGreaterThanOrEqual(13.9);
    expect(m.every((v) => Number.isFinite(v))).toBe(true);
    expect(marcasEje(5, 5).length).toBeGreaterThan(1);
  });
});

import { agruparResultados } from "./examenes";

describe("agrupar resultados", () => {
  it("agrupa por examen sin importar tildes y ordena por fecha", () => {
    const g = agruparResultados([
      { id: "1", fecha: "2026-06-01", examen: "Hemoglobina", valor: 11.5, unidad: "g/dL" },
      { id: "2", fecha: "2026-09-01", examen: "hemoglobina", valor: 12.4, unidad: "g/dL" },
      { id: "3", fecha: "2026-10-15", examen: "Ácido úrico", valor: 7.9, unidad: "mg/dL" },
      { id: "4", fecha: "2026-03-01", examen: "Hemoglobína", valor: 10.9, unidad: "g/dL" },
    ]);
    expect(g.map((x) => x.examen)).toEqual(["Ácido úrico", "hemoglobina"]);
    expect(g[1].puntos.map((p) => p.valor)).toEqual([10.9, 11.5, 12.4]);
    expect(g[1].anterior?.valor).toBe(11.5);
    expect(g[0].anterior).toBeNull();
  });
});
