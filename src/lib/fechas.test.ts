import { describe, expect, it } from "vitest";
import {
  calcularEdad,
  diasEntre,
  esFecha,
  esHora,
  fechaEnChile,
  horaEnChile,
  horaFin,
  inicioSemana,
  sumarDias,
  sumarMeses,
} from "./fechas";

describe("fechas", () => {
  it("suma meses sin pasarse de fin de mes", () => {
    expect(sumarMeses("2026-12-01", 3)).toBe("2027-03-01");
    expect(sumarMeses("2026-01-31", 1)).toBe("2026-02-28");
    expect(sumarMeses("2028-01-31", 1)).toBe("2028-02-29");
    expect(sumarMeses("2026-08-31", 6)).toBe("2027-02-28");
    expect(sumarMeses("2026-05-15", 12)).toBe("2027-05-15");
  });

  it("suma días y cuenta días entre fechas", () => {
    expect(sumarDias("2026-12-30", 3)).toBe("2027-01-02");
    expect(sumarDias("2026-03-01", -1)).toBe("2026-02-28");
    expect(diasEntre("2026-12-01", "2026-12-08")).toBe(7);
    expect(diasEntre("2026-12-08", "2026-12-01")).toBe(-7);
  });

  it("encuentra el lunes de la semana", () => {
    expect(inicioSemana("2026-12-01")).toBe("2026-11-30"); // martes
    expect(inicioSemana("2026-11-30")).toBe("2026-11-30"); // lunes
    expect(inicioSemana("2026-12-06")).toBe("2026-11-30"); // domingo
  });

  it("convierte timestamps a fecha y hora de Chile", () => {
    // Verano (UTC-3)
    expect(fechaEnChile("2027-03-02T13:00:00Z")).toBe("2027-03-02");
    expect(horaEnChile("2027-03-02T13:00:00Z")).toBe("10:00");
    // Invierno (UTC-4)
    expect(horaEnChile("2026-07-15T14:30:00Z")).toBe("10:30");
    // Cambio de día
    expect(fechaEnChile("2026-12-01T02:00:00Z")).toBe("2026-11-30");
    expect(horaFin("2027-03-02T13:00:00Z", 45)).toBe("10:45");
  });

  it("valida fechas y horas", () => {
    expect(esFecha("2026-02-29")).toBe(false);
    expect(esFecha("2028-02-29")).toBe(true);
    expect(esFecha("2026-13-01")).toBe(false);
    expect(esHora("09:30")).toBe(true);
    expect(esHora("24:00")).toBe(false);
    expect(esHora("9:30")).toBe(false);
  });

  it("calcula la edad", () => {
    expect(calcularEdad("1968-04-12", "2026-04-11")).toBe(57);
    expect(calcularEdad("1968-04-12", "2026-04-12")).toBe(58);
  });
});
