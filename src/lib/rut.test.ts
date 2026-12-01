import { describe, expect, it } from "vitest";
import { calcularDv, formatearRut, normalizarRut, validarRut } from "./rut";

describe("RUT chileno", () => {
  it("calcula el dígito verificador", () => {
    expect(calcularDv("12345678")).toBe("5");
    expect(calcularDv("11111111")).toBe("1");
    expect(calcularDv("10000013")).toBe("K");
    expect(calcularDv("6")).toBe("K");
    expect(calcularDv("19")).toBe("1");
  });

  it("normaliza distintas formas de escribirlo", () => {
    expect(normalizarRut("12.345.678-5")).toBe("12345678-5");
    expect(normalizarRut("12345678-5")).toBe("12345678-5");
    expect(normalizarRut("123456785")).toBe("12345678-5");
    expect(normalizarRut(" 12 345 678 5 ")).toBe("12345678-5");
    expect(normalizarRut("10.000.013-k")).toBe("10000013-K");
    expect(normalizarRut("012.345.678-5")).toBe("12345678-5");
  });

  it("rechaza RUT inválidos", () => {
    expect(normalizarRut("12.345.678-9")).toBeNull();
    expect(normalizarRut("")).toBeNull();
    expect(normalizarRut("abc")).toBeNull();
    expect(normalizarRut("0-0")).toBeNull();
    expect(normalizarRut("12.345.678-X")).toBeNull();
    expect(validarRut("11.111.111-2")).toBe(false);
    expect(validarRut("11.111.111-1")).toBe(true);
  });

  it("formatea con puntos y guion", () => {
    expect(formatearRut("12345678-5")).toBe("12.345.678-5");
    expect(formatearRut("10000013-K")).toBe("10.000.013-K");
    expect(formatearRut("6-K")).toBe("6-K");
    expect(formatearRut("no es rut")).toBe("no es rut");
  });
});
