import { describe, expect, it } from "vitest";
import { leerItems, plantillasQueAplican, unirExamenes } from "./medicamentos";

const plantillas = [
  { medicamento: "Metotrexato", examenes: "Hemograma, perfil hepático, creatinina", cada_meses: 3 },
  { medicamento: "Hidroxicloroquina", examenes: "Control oftalmológico", cada_meses: 12 },
  { medicamento: "Prednisona", examenes: "Glicemia", cada_meses: 6 },
];

describe("exámenes sugeridos por medicamento", () => {
  it("encuentra las plantillas sin importar mayúsculas ni tildes", () => {
    const items = [
      { medicamento: "METOTREXATO 2,5 mg comprimidos" },
      { medicamento: "Ácido fólico 1 mg" },
      { medicamento: "hidroxicloroquína 200 mg" },
    ];
    expect(plantillasQueAplican(items, plantillas).map((p) => p.medicamento)).toEqual([
      "Metotrexato",
      "Hidroxicloroquina",
    ]);
  });

  it("une exámenes sin repetir", () => {
    expect(unirExamenes("Hemograma, VHS", "hemograma, Perfil hepático.", null, "Perfil hepatico; creatinina")).toBe(
      "Hemograma, VHS, Perfil hepático, creatinina",
    );
    expect(unirExamenes("", undefined)).toBe("");
  });

  it("lee los medicamentos guardados e ignora datos inválidos", () => {
    expect(leerItems([{ medicamento: "Metotrexato", indicacion: "6 comp. semanales" }])).toEqual([
      { medicamento: "Metotrexato", indicacion: "6 comp. semanales", cantidad: "" },
    ]);
    expect(leerItems("no es una lista")).toEqual([]);
  });
});
