import { describe, expect, it } from "vitest";
import { mensualConPagoAnual, precioAnual, precioFundador } from "./planes";

describe("planes", () => {
  it("el pago anual regala dos meses", () => {
    expect(precioAnual(29990)).toBe(299900);
    expect(mensualConPagoAnual(29990)).toBe(24992);
  });

  it("el precio fundador queda en un valor redondo terminado en 990", () => {
    expect(precioFundador(29990)).toBe(17990); // 40% menos = 17.994
    expect(precioFundador(19990)).toBe(11990); // 40% menos = 11.994
  });
});
