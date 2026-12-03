import { describe, expect, it } from "vitest";
import { contenidoCanonico, esquemaDocumento, leerDocumento, resumenDocumento, urlDocumento } from "./documentos";

const ID = "11111111-1111-4111-8111-111111111111";

describe("documentos", () => {
  it("valida una orden y limpia los textos vacíos", () => {
    const d = esquemaDocumento.parse({
      tipo: "orden_examenes",
      fecha: "2026-12-03",
      datos: { examenes: ["Hemograma", "VHS"], diagnostico: "  ", indicaciones: "Ayuno de 8 horas" },
    });
    expect(d.tipo === "orden_examenes" && d.datos.diagnostico).toBeUndefined();
    expect(esquemaDocumento.safeParse({ tipo: "orden_examenes", fecha: "2026-12-03", datos: { examenes: [] } }).success).toBe(false);
    expect(esquemaDocumento.safeParse({ tipo: "otro", fecha: "2026-12-03", datos: {} }).success).toBe(false);
    expect(esquemaDocumento.safeParse({ tipo: "certificado", fecha: "3/12/2026", datos: { texto: "x" } }).success).toBe(false);
  });

  it("resume la orden con los primeros exámenes y el certificado con su tipo", () => {
    const orden = leerDocumento({
      tipo: "orden_examenes",
      fecha: "2026-12-03",
      datos: { examenes: ["Hemograma", "VHS", "PCR", "Perfil hepático", "Creatinina"] },
    })!;
    expect(resumenDocumento(orden)).toBe("Hemograma, VHS, PCR y 2 más");
    const cert = leerDocumento({
      tipo: "certificado",
      fecha: "2026-12-03",
      datos: { texto: "Certifico que…", plantilla: "reposo" },
    })!;
    expect(resumenDocumento(cert)).toBe("Reposo (estudios u otros fines)");
    const libre = leerDocumento({ tipo: "certificado", fecha: "2026-12-03", datos: { texto: "Texto   libre", plantilla: "libre" } })!;
    expect(resumenDocumento(libre)).toBe("Texto libre");
  });

  it("arma la misma dirección del PDF que usan los formularios", () => {
    const url = urlDocumento(ID, {
      tipo: "orden_examenes",
      fecha: "2026-12-03",
      datos: { examenes: ["Hemograma", "VHS"], firma: true },
    });
    expect(url.startsWith(`/pacientes/${ID}/orden-examenes/pdf?`)).toBe(true);
    const p = new URL(url, "https://x").searchParams;
    expect(p.get("examenes")).toBe("Hemograma\nVHS");
    expect(p.get("firma")).toBe("1");
    expect(p.has("diagnostico")).toBe(false);
  });

  it("el contenido canónico no depende del orden de las claves", () => {
    const a = contenidoCanonico({ tipo: "certificado", fecha: "2026-12-03", datos: { texto: "x", diagnostico: "y" } });
    const b = contenidoCanonico({ tipo: "certificado", fecha: "2026-12-03", datos: { diagnostico: "y", texto: "x", firma: false } });
    expect(a).toBe(b);
  });

  it("un documento guardado con datos inválidos no se lee", () => {
    expect(leerDocumento({ tipo: "certificado", fecha: "2026-12-03", datos: { texto: "" } })).toBeNull();
  });
});
