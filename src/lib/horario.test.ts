import { describe, expect, it } from "vitest";
import { aHora, aMinutos, distribuir, rangoHoras } from "./horario";

describe("horario", () => {
  it("convierte horas y minutos", () => {
    expect(aMinutos("13:45")).toBe(825);
    expect(aHora(825)).toBe("13:45");
    expect(aHora(480)).toBe("08:00");
  });

  it("muestra de 8 a 20 y se amplía si hay citas fuera de ese rango", () => {
    expect(rangoHoras([])).toEqual({ desde: 8, hasta: 20 });
    expect(rangoHoras([{ id: "a", inicioMin: 7 * 60 + 30, duracion: 30 }])).toEqual({ desde: 7, hasta: 20 });
    expect(rangoHoras([{ id: "a", inicioMin: 20 * 60, duracion: 45 }])).toEqual({ desde: 8, hasta: 21 });
  });

  it("pone lado a lado solo las citas que se superponen", () => {
    const r = distribuir([
      { id: "a", inicioMin: 540, duracion: 30 }, // 9:00-9:30
      { id: "b", inicioMin: 555, duracion: 30 }, // 9:15-9:45 (choca con a)
      { id: "c", inicioMin: 570, duracion: 30 }, // 9:30-10:00 (choca con b, no con a)
      { id: "d", inicioMin: 660, duracion: 30 }, // 11:00 sola
    ]);
    expect(r.get("a")).toEqual({ columna: 0, columnas: 2 });
    expect(r.get("b")).toEqual({ columna: 1, columnas: 2 });
    expect(r.get("c")).toEqual({ columna: 0, columnas: 2 });
    expect(r.get("d")).toEqual({ columna: 0, columnas: 1 });
  });

  it("una cita que termina justo cuando empieza otra no se superpone", () => {
    const r = distribuir([
      { id: "a", inicioMin: 540, duracion: 30 },
      { id: "b", inicioMin: 570, duracion: 30 },
    ]);
    expect(r.get("a")).toEqual({ columna: 0, columnas: 1 });
    expect(r.get("b")).toEqual({ columna: 0, columnas: 1 });
  });
});
