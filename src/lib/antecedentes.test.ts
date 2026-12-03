import { describe, expect, it } from "vitest";
import { antecedentesFaltantes, antecedentesRegistrados, correspondeGineco } from "./antecedentes";

describe("antecedentes", () => {
  it("lista solo lo registrado, en orden, con los hábitos juntos y «Otros» al final", () => {
    const r = antecedentesRegistrados({
      antecedentes: "Vacuna influenza 2026",
      morbidos: " Hipertensión arterial ",
      familiares: "",
      tabaco: "No fuma",
      drogas: "Niega",
      diagnosticos: "Artritis reumatoide",
      alergias: "Sulfas",
    });
    expect(r.map((x) => x.titulo)).toEqual(["Diagnósticos", "Mórbidos", "Hábitos", "Otros"]);
    expect(r[1].texto).toBe("Hipertensión arterial");
    expect(r[2].texto).toBe("Tabaco: No fuma · Drogas: Niega");
  });

  it("sin ficha no hay antecedentes", () => {
    expect(antecedentesRegistrados(null)).toEqual([]);
  });

  it("los gineco-obstétricos no se piden a hombres, salvo que ya tengan algo", () => {
    expect(correspondeGineco("F", null)).toBe(true);
    expect(correspondeGineco(null, null)).toBe(true);
    expect(correspondeGineco("M", null)).toBe(false);
    expect(correspondeGineco("M", "Algo")).toBe(true);
  });

  it("recuerda los tipos que faltan", () => {
    expect(antecedentesFaltantes({ morbidos: "HTA", tabaco: "No" }, "M")).toEqual([
      "Quirúrgicos",
      "Familiares",
      "Laborales",
    ]);
    expect(antecedentesFaltantes(null, "F")).toEqual([
      "Mórbidos",
      "Quirúrgicos",
      "Gineco-obstétricos",
      "Familiares",
      "Laborales",
      "Hábitos",
    ]);
  });
});
