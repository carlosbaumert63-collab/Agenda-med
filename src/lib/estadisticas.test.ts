import { describe, expect, it } from "vitest";
import { etiquetaMes, leerEstadisticas, nombreMesCompleto, tasaInasistencia } from "./estadisticas";

const mes = (m: string, atendidas: number, no_asistio: number) => ({
  mes: m, atendidas, no_asistio, canceladas: 0, sin_cerrar: 0, nuevos: 0,
});

describe("estadísticas", () => {
  it("lee los datos y pone ceros si falta algo", () => {
    const e = leerEstadisticas({ pacientes: "12", por_mes: [mes("2026-12", 3, 1)], prevision: null });
    expect(e.pacientes).toBe(12);
    expect(e.controles_atrasados).toBe(0);
    expect(e.prevision).toEqual([]);
    expect(e.por_mes).toHaveLength(1);
    expect(leerEstadisticas(null).diagnosticos).toEqual([]);
  });

  it("calcula la inasistencia de los últimos 3 meses", () => {
    const meses = [mes("2026-09", 50, 50), mes("2026-10", 18, 2), mes("2026-11", 9, 1), mes("2026-12", 0, 0)];
    expect(tasaInasistencia(meses)).toBe(10); // 3 de 30
    expect(tasaInasistencia([mes("2026-12", 0, 0)])).toBeNull();
  });

  it("nombra los meses", () => {
    expect(etiquetaMes("2026-12")).toBe("dic");
    expect(etiquetaMes("2027-01")).toBe("ene 27");
    expect(nombreMesCompleto("2026-12")).toBe("diciembre de 2026");
  });
});

describe("marcas del eje", () => {
  it("son enteras, desde 0 y cubren el máximo", async () => {
    const { marcasEnteras } = await import("./estadisticas");
    expect(marcasEnteras(7)).toEqual([0, 5, 10]);
    expect(marcasEnteras(2)).toEqual([0, 1, 2]);
    expect(marcasEnteras(0)).toEqual([0, 1]);
    expect(marcasEnteras(140)).toEqual([0, 50, 100, 150]);
  });
});
