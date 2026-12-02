import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import type { ItemReceta } from "@/lib/medicamentos";

type DatosBasePdf = {
  tamano: "carta" | "media_carta";
  medico: { nombre: string; especialidad: string | null; rut: string | null; registro: string | null };
  consulta: {
    nombre: string;
    direccion: string | null;
    comuna: string | null;
    telefono: string | null;
    email: string | null;
  };
  paciente: { nombre: string; rut: string; edad: number | null };
  /** "1 de diciembre de 2026" */
  fechaTexto: string;
  diagnostico: string | null;
  indicaciones: string | null;
  firma: { bytes: Uint8Array; tipo: "png" | "jpg" } | null;
  folio: string;
  anulada: boolean;
};

export type DatosRecetaPdf = DatosBasePdf & {
  items: ItemReceta[];
  /** Si es crónica: "1 de marzo de 2027". */
  cronicaHasta: string | null;
};

export type DatosOrdenPdf = DatosBasePdf & { examenes: string[] };

/** Informe de una atención: secciones como «Motivo», «Examen físico», etc. */
export type DatosInformePdf = DatosBasePdf & { secciones: { titulo: string; texto: string }[] };

/** Certificado médico: un texto libre (puede tener varios párrafos). */
export type DatosCertificadoPdf = DatosBasePdf & { texto: string };

// Caracteres extra (fuera de Latin-1) que sí existen en la codificación WinAnsi
// de las fuentes estándar del PDF.
const EXTRAS_WINANSI = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");
const REEMPLAZOS: Record<string, string> = { "≥": ">=", "≤": "<=", "→": "->", "½": "1/2", "¼": "1/4", "\t": " " };

/** Deja el texto solo con caracteres que la fuente estándar del PDF puede dibujar. */
export function textoParaPdf(texto: string): string {
  let salida = "";
  for (const c of texto.normalize("NFC")) {
    const codigo = c.codePointAt(0)!;
    if ((codigo >= 0x20 && codigo <= 0x7e) || (codigo >= 0xa0 && codigo <= 0xff) || EXTRAS_WINANSI.has(c)) {
      salida += c;
    } else if (REEMPLAZOS[c]) {
      salida += REEMPLAZOS[c];
    } else if (c === "\n" || c === "\r") {
      salida += c;
    }
  }
  return salida;
}

/** Corta un texto en líneas que caben en el ancho dado. */
export function cortarLineas(texto: string, fuente: PDFFont, tamano: number, ancho: number): string[] {
  const lineas: string[] = [];
  for (const parrafo of textoParaPdf(texto).split(/\r?\n/)) {
    let actual = "";
    for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
      const prueba = actual ? `${actual} ${palabra}` : palabra;
      if (fuente.widthOfTextAtSize(prueba, tamano) <= ancho) {
        actual = prueba;
        continue;
      }
      if (actual) lineas.push(actual);
      // Palabra más larga que el ancho: se corta por letras.
      let resto = palabra;
      while (fuente.widthOfTextAtSize(resto, tamano) > ancho) {
        let n = resto.length - 1;
        while (n > 1 && fuente.widthOfTextAtSize(resto.slice(0, n), tamano) > ancho) n--;
        lineas.push(resto.slice(0, n));
        resto = resto.slice(n);
      }
      actual = resto;
    }
    lineas.push(actual);
  }
  return lineas;
}

const MEDIDAS = {
  carta: { ancho: 612, alto: 792, margen: 54, texto: 11, titulo: 15, firmaAncho: 160, firmaAlto: 64 },
  media_carta: { ancho: 396, alto: 612, margen: 34, texto: 9.5, titulo: 12.5, firmaAncho: 120, firmaAlto: 48 },
} as const;

const NEGRO = rgb(0.08, 0.14, 0.17);
const GRIS = rgb(0.38, 0.45, 0.5);
const MARCA = rgb(0.09, 0.45, 0.48);

/** Genera el PDF de una receta médica simple (formato chileno). */
export function generarRecetaPdf(d: DatosRecetaPdf): Promise<Uint8Array> {
  return generarDocumento(d, { tipo: "receta", items: d.items, cronicaHasta: d.cronicaHasta });
}

/** Genera el PDF de una orden de exámenes con el mismo formato de la receta. */
export function generarOrdenExamenesPdf(d: DatosOrdenPdf): Promise<Uint8Array> {
  return generarDocumento(d, { tipo: "orden", examenes: d.examenes });
}

/** Genera el PDF del informe de una atención (evolución del paciente). */
export function generarInformePdf(d: DatosInformePdf): Promise<Uint8Array> {
  return generarDocumento(d, { tipo: "informe", secciones: d.secciones });
}

/** Genera el PDF de un certificado médico simple. */
export function generarCertificadoPdf(d: DatosCertificadoPdf): Promise<Uint8Array> {
  return generarDocumento(d, { tipo: "certificado", texto: d.texto });
}

type Cuerpo =
  | { tipo: "receta"; items: ItemReceta[]; cronicaHasta: string | null }
  | { tipo: "orden"; examenes: string[] }
  | { tipo: "informe"; secciones: { titulo: string; texto: string }[] }
  | { tipo: "certificado"; texto: string };

const NOMBRES: Record<Cuerpo["tipo"], { titulo: string; nombre: string }> = {
  receta: { titulo: "RECETA MÉDICA", nombre: "Receta médica" },
  orden: { titulo: "ORDEN DE EXÁMENES", nombre: "Orden de exámenes" },
  informe: { titulo: "INFORME DE ATENCIÓN", nombre: "Informe de atención" },
  certificado: { titulo: "CERTIFICADO MÉDICO", nombre: "Certificado médico" },
};

async function generarDocumento(d: DatosBasePdf, cuerpo: Cuerpo): Promise<Uint8Array> {
  const titulo = NOMBRES[cuerpo.tipo].titulo;
  const m = MEDIDAS[d.tamano];
  const pdf = await PDFDocument.create();
  pdf.setTitle(textoParaPdf(`${NOMBRES[cuerpo.tipo].nombre} - ${d.paciente.nombre}`));
  pdf.setAuthor(textoParaPdf(d.medico.nombre));
  pdf.setCreator("Agenda Med");

  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  const cursiva = await pdf.embedFont(StandardFonts.HelveticaOblique);
  let firma: PDFImage | null = null;
  if (d.firma) {
    try {
      firma = d.firma.tipo === "png" ? await pdf.embedPng(d.firma.bytes) : await pdf.embedJpg(d.firma.bytes);
    } catch {
      firma = null; // Imagen dañada: se imprime sin firma (queda la línea para firmar).
    }
  }

  const anchoUtil = m.ancho - m.margen * 2;
  const interlinea = m.texto * 1.38;
  // Espacio reservado abajo para la firma y el pie.
  const altoFirma = m.firmaAlto + m.texto * 4.5;
  const limiteInferior = m.margen + altoFirma;

  let pagina: PDFPage = pdf.addPage([m.ancho, m.alto]);
  let y = m.alto - m.margen;

  const escribir = (
    texto: string,
    opciones: { fuente?: PDFFont; tamano?: number; color?: ReturnType<typeof rgb>; x?: number; ancho?: number } = {},
  ) => {
    const fuente = opciones.fuente ?? normal;
    const tamano = opciones.tamano ?? m.texto;
    const x = opciones.x ?? m.margen;
    const ancho = opciones.ancho ?? anchoUtil - (x - m.margen);
    for (const linea of cortarLineas(texto, fuente, tamano, ancho)) {
      if (y - tamano < limiteInferior) nuevaPagina();
      pagina.drawText(linea, { x, y: y - tamano, size: tamano, font: fuente, color: opciones.color ?? NEGRO });
      y -= tamano * 1.38;
    }
  };

  const linea = (grosor = 0.8, color = rgb(0.8, 0.85, 0.87)) => {
    pagina.drawLine({
      start: { x: m.margen, y },
      end: { x: m.ancho - m.margen, y },
      thickness: grosor,
      color,
    });
  };

  const nuevaPagina = () => {
    pagina = pdf.addPage([m.ancho, m.alto]);
    y = m.alto - m.margen;
    escribir(`${NOMBRES[cuerpo.tipo].nombre} de ${d.paciente.nombre} (continuación)`, {
      fuente: cursiva,
      color: GRIS,
    });
    y -= interlinea * 0.5;
  };

  // Encabezado: datos del médico y de la consulta.
  escribir(d.medico.nombre, { fuente: negrita, tamano: m.titulo, color: MARCA });
  if (d.medico.especialidad) escribir(d.medico.especialidad, { fuente: negrita });
  const identificacion = [
    d.medico.rut ? `RUT ${d.medico.rut}` : null,
    d.medico.registro ? `Registro Superintendencia de Salud N° ${d.medico.registro}` : null,
  ].filter(Boolean);
  if (identificacion.length) escribir(identificacion.join(" · "));
  if (d.consulta.nombre && d.consulta.nombre !== d.medico.nombre) escribir(d.consulta.nombre, { color: GRIS });
  const contacto = [
    [d.consulta.direccion, d.consulta.comuna].filter(Boolean).join(", "),
    d.consulta.telefono ? `Tel. ${d.consulta.telefono}` : null,
    d.consulta.email,
  ].filter(Boolean);
  if (contacto.length) escribir(contacto.join(" · "), { tamano: m.texto - 1, color: GRIS });
  y -= interlinea * 0.4;
  linea(1.2, MARCA);
  y -= interlinea * 0.6;

  // Título y fecha.
  const fecha = textoParaPdf([d.consulta.comuna, d.fechaTexto].filter(Boolean).join(", "));
  const anchoFecha = normal.widthOfTextAtSize(fecha, m.texto);
  pagina.drawText(textoParaPdf(titulo), { x: m.margen, y: y - m.titulo, size: m.titulo, font: negrita, color: NEGRO });
  pagina.drawText(fecha, {
    x: m.ancho - m.margen - anchoFecha,
    y: y - m.titulo,
    size: m.texto,
    font: normal,
    color: NEGRO,
  });
  y -= m.titulo * 1.9;

  // Paciente.
  escribir(`Paciente: ${d.paciente.nombre}`, { fuente: negrita });
  escribir([`RUT: ${d.paciente.rut}`, d.paciente.edad != null ? `Edad: ${d.paciente.edad} años` : null].filter(Boolean).join("  ·  "));
  if (d.diagnostico) escribir(`Diagnóstico: ${d.diagnostico}`);
  y -= interlinea * 0.4;
  linea();
  y -= interlinea * 0.7;

  const sangria = m.margen + m.texto * 1.6;
  const numero = (i: number) =>
    pagina.drawText(`${i + 1}.`, { x: m.margen, y: y - m.texto, size: m.texto, font: negrita, color: NEGRO });

  if (cuerpo.tipo === "receta") {
    // Medicamentos.
    escribir("Rp.", { fuente: negrita, tamano: m.titulo });
    y -= interlinea * 0.2;
    cuerpo.items.forEach((item, i) => {
      if (y - interlinea * 3 < limiteInferior) nuevaPagina();
      numero(i);
      escribir(item.medicamento, { fuente: negrita, x: sangria });
      escribir(item.indicacion, { x: sangria });
      if (item.cantidad) escribir(`Cantidad: ${item.cantidad}`, { x: sangria, color: GRIS });
      y -= interlinea * 0.5;
    });
  } else if (cuerpo.tipo === "informe") {
    cuerpo.secciones.forEach((seccion) => {
      if (y - interlinea * 2.5 < limiteInferior) nuevaPagina();
      escribir(seccion.titulo, { fuente: negrita, color: MARCA });
      escribir(seccion.texto);
      y -= interlinea * 0.6;
    });
  } else if (cuerpo.tipo === "certificado") {
    y -= interlinea * 0.4;
    escribir(cuerpo.texto, { tamano: m.texto + 0.5 });
  } else {
    escribir("Solicito los siguientes exámenes:", { fuente: negrita });
    y -= interlinea * 0.3;
    cuerpo.examenes.forEach((examen, i) => {
      if (y - interlinea * 1.5 < limiteInferior) nuevaPagina();
      numero(i);
      escribir(examen, { x: sangria });
      y -= interlinea * 0.15;
    });
  }

  if (d.indicaciones) {
    y -= interlinea * 0.3;
    escribir("Indicaciones", { fuente: negrita });
    escribir(d.indicaciones);
  }
  if (cuerpo.tipo === "receta" && cuerpo.cronicaHasta) {
    y -= interlinea * 0.3;
    escribir(`Receta de uso crónico. Válida hasta el ${cuerpo.cronicaHasta}.`, { fuente: cursiva });
  }

  // Firma (siempre en la última página, abajo a la derecha).
  const anchoLinea = Math.min(m.firmaAncho + 30, anchoUtil / 2);
  const xLinea = m.ancho - m.margen - anchoLinea;
  const yLinea = m.margen + m.texto * 3.6;
  if (firma) {
    const escala = Math.min(m.firmaAncho / firma.width, m.firmaAlto / firma.height, 1);
    const w = firma.width * escala;
    const h = firma.height * escala;
    pagina.drawImage(firma, { x: xLinea + (anchoLinea - w) / 2, y: yLinea + 2, width: w, height: h });
  }
  pagina.drawLine({ start: { x: xLinea, y: yLinea }, end: { x: xLinea + anchoLinea, y: yLinea }, thickness: 0.8, color: NEGRO });
  const centrado = (texto: string, yTexto: number, fuente: PDFFont, tamano: number, color = NEGRO) => {
    const t = textoParaPdf(texto);
    const w = fuente.widthOfTextAtSize(t, tamano);
    pagina.drawText(t, { x: xLinea + (anchoLinea - w) / 2, y: yTexto, size: tamano, font: fuente, color });
  };
  centrado(d.medico.nombre, yLinea - m.texto * 1.2, negrita, m.texto - 1);
  centrado(d.medico.rut ? `RUT ${d.medico.rut} · Firma y timbre` : "Firma y timbre", yLinea - m.texto * 2.3, normal, m.texto - 1.5, GRIS);

  // Pie y marca de anulada en todas las páginas.
  const paginas = pdf.getPages();
  paginas.forEach((p, i) => {
    const pie = textoParaPdf(`Folio ${d.folio} · Página ${i + 1} de ${paginas.length}`);
    p.drawText(pie, { x: m.margen, y: m.margen / 2, size: m.texto - 2.5, font: normal, color: GRIS });
    if (d.anulada) {
      p.drawText("ANULADA", {
        x: m.ancho * 0.16,
        y: m.alto * 0.36,
        size: m.ancho * 0.17,
        font: negrita,
        color: rgb(0.8, 0.1, 0.1),
        opacity: 0.25,
        rotate: degrees(32),
      });
    }
  });

  return pdf.save();
}
