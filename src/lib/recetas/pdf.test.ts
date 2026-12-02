import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { generarRecetaPdf, textoParaPdf, type DatosRecetaPdf } from "./pdf";

const base: DatosRecetaPdf = {
  tamano: "media_carta",
  medico: { nombre: "Dr. Carlos Muñoz", especialidad: "Reumatología", rut: "12.345.678-5", registro: "123456" },
  consulta: {
    nombre: "Reumatología Dr. Muñoz",
    direccion: "Av. Providencia 1234, of. 501",
    comuna: "Providencia",
    telefono: "+56 2 2345 6789",
    email: "consulta@ejemplo.cl",
  },
  paciente: { nombre: "Ana María Pérez Soto", rut: "11.111.111-1", edad: 54 },
  fechaTexto: "1 de diciembre de 2026",
  diagnostico: "Artritis reumatoide",
  items: [
    { medicamento: "Metotrexato 2,5 mg comprimidos", indicacion: "Tomar 6 comprimidos una vez por semana, los lunes", cantidad: "3 cajas" },
    { medicamento: "Ácido fólico 1 mg comprimidos", indicacion: "1 comprimido al día, excepto el lunes", cantidad: "" },
  ],
  indicaciones: "Control con exámenes en 3 meses.",
  cronicaHasta: "1 de marzo de 2027",
  firma: null,
  folio: "A1B2C3D4",
  anulada: false,
};

describe("PDF de la receta", () => {
  it("genera una página en media carta y en carta", async () => {
    for (const tamano of ["media_carta", "carta"] as const) {
      const bytes = await generarRecetaPdf({ ...base, tamano });
      expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
      const doc = await PDFDocument.load(bytes);
      expect(doc.getPageCount()).toBe(1);
      const { width, height } = doc.getPage(0).getSize();
      expect([width, height]).toEqual(tamano === "carta" ? [612, 792] : [396, 612]);
    }
  });

  it("pasa a una segunda página si hay muchos medicamentos", async () => {
    const items = Array.from({ length: 12 }, (_, i) => ({
      medicamento: `Medicamento de prueba número ${i + 1} con un nombre bastante largo 500 mg`,
      indicacion: "Tomar un comprimido cada ocho horas después de las comidas durante treinta días seguidos.",
      cantidad: "2 cajas",
    }));
    const doc = await PDFDocument.load(await generarRecetaPdf({ ...base, items, anulada: true }));
    expect(doc.getPageCount()).toBeGreaterThan(1);
  });

  it("no se cae con caracteres que la fuente no tiene", async () => {
    expect(textoParaPdf("Dosis ≥ 2 😀 ñandú “ok”")).toBe("Dosis >= 2  ñandú “ok”");
    const bytes = await generarRecetaPdf({ ...base, diagnostico: "Gota 😀 ≥ 3 crisis/año", items: [{ medicamento: "Colchicina ½ mg", indicacion: "→ 1 al día", cantidad: "" }] });
    expect(bytes.length).toBeGreaterThan(1000);
  });
});

describe("PDF de la orden de exámenes", () => {
  it("genera la orden con la lista de exámenes", async () => {
    const { generarOrdenExamenesPdf } = await import("./pdf");
    const { items: _items, cronicaHasta: _c, ...comun } = base;
    void _items;
    void _c;
    const bytes = await generarOrdenExamenesPdf({
      ...comun,
      examenes: ["Hemograma", "VHS", "PCR", "Perfil hepático", "Creatinina"],
      indicaciones: "Ayuno de 8 horas",
    });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getTitle()).toContain("Orden de exámenes");
  });
});

describe("PDF del informe y del certificado", () => {
  const { items: _items, cronicaHasta: _c, ...comun } = base;
  void _items;
  void _c;

  it("genera el informe de una atención con sus secciones", async () => {
    const { generarInformePdf } = await import("./pdf");
    const bytes = await generarInformePdf({
      ...comun,
      secciones: [
        { titulo: "Motivo de consulta", texto: "Control" },
        { titulo: "Examen físico", texto: "Articulaciones dolorosas (NAD 28): 2\nArticulaciones inflamadas (NAT 28): 1" },
        { titulo: "Indicaciones y plan", texto: "Mantener metotrexato 15 mg/semana." },
      ],
    });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getTitle()).toBe("Informe de atención - Ana María Pérez Soto");
  });

  it("pasa a otra página si el informe es largo", async () => {
    const { generarInformePdf } = await import("./pdf");
    const largo = Array.from({ length: 60 }, (_, i) => `Hallazgo número ${i + 1}: sin alteraciones`).join("\n");
    const bytes = await generarInformePdf({ ...comun, secciones: [{ titulo: "Examen físico", texto: largo }] });
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(1);
  });

  it("genera el certificado médico", async () => {
    const { generarCertificadoPdf } = await import("./pdf");
    const bytes = await generarCertificadoPdf({
      ...comun,
      diagnostico: null,
      indicaciones: null,
      texto: "Certifico que Ana María Pérez Soto, RUT 11.111.111-1, asistió a consulta médica en esta fecha.",
    });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getTitle()).toBe("Certificado médico - Ana María Pérez Soto");
  });
});
