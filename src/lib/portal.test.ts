import { describe, expect, it } from "vitest";
import { describirPreferencia, formatearPesos } from "./portal";

describe("portal de pacientes", () => {
  it("formatea pesos chilenos", () => {
    expect(formatearPesos(45000)).toBe("$45.000");
    expect(formatearPesos(120000)).toBe("$120.000");
  });

  it("describe los días y el horario que prefiere el paciente", () => {
    expect(describirPreferencia(["mie", "lun"], "manana")).toBe("Lunes o miércoles, en la mañana");
    expect(describirPreferencia(["vie"], "tarde")).toBe("Viernes, en la tarde");
    expect(describirPreferencia([], "cualquiera")).toBe("Cualquier día, a cualquier hora");
    expect(describirPreferencia(["lun", "mar", "mie"], "tarde")).toBe("Lunes, martes o miércoles, en la tarde");
  });
});

import { proximaFechaPreferida } from "./portal";

describe("fecha sugerida para la hora", () => {
  // 2026-12-01 es martes.
  it("sin preferencia: mañana (saltando el domingo)", () => {
    expect(proximaFechaPreferida("2026-12-01", [])).toBe("2026-12-02");
    expect(proximaFechaPreferida("2026-12-05", [])).toBe("2026-12-07"); // sábado -> lunes
  });
  it("con días preferidos: el próximo que calce", () => {
    expect(proximaFechaPreferida("2026-12-01", ["lun", "vie"])).toBe("2026-12-04");
    expect(proximaFechaPreferida("2026-12-01", ["mar"])).toBe("2026-12-08");
  });
});
