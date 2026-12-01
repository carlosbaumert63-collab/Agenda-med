import { describe, expect, it } from "vitest";
import { clasesColor, leerEtiquetas, nombreColor } from "./colores";

describe("colores de las citas", () => {
  it("lee solo nombres válidos", () => {
    expect(leerEtiquetas({ verde: " Primera consulta ", morado: "x", azul: "", rojo: 3 })).toEqual({
      verde: "Primera consulta",
    });
    expect(leerEtiquetas(null)).toEqual({});
    expect(leerEtiquetas(["verde"])).toEqual({});
  });

  it("muestra el nombre elegido o el del color", () => {
    expect(nombreColor("verde", { verde: "Primera consulta" })).toBe("Primera consulta");
    expect(nombreColor("azul", {})).toBe("Azul");
    expect(nombreColor(null, {})).toBeNull();
  });

  it("sin color usa el de la app", () => {
    expect(clasesColor(null).borde).toBe("border-marca-500");
    expect(clasesColor("rojo").borde).toBe("border-cita-rojo");
  });
});
