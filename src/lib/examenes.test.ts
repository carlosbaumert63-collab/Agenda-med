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
