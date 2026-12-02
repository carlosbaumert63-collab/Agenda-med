/** Plantillas de certificado médico simple. Los «__» marcan lo que hay que completar. */

const CIERRE = "Se extiende el presente certificado a petición del interesado, para los fines que estime conveniente.";

export type DatosCertificado = { nombre: string; rut: string; fecha: string };

export const PLANTILLAS_CERTIFICADO = [
  {
    id: "asistencia",
    nombre: "Asistencia a consulta",
    texto: (d: DatosCertificado) =>
      `Certifico que ${d.nombre}, RUT ${d.rut}, asistió a consulta médica el ${d.fecha}, entre las __:__ y las __:__ horas.\n\n${CIERRE}`,
  },
  {
    id: "reposo",
    nombre: "Reposo (estudios u otros fines)",
    texto: (d: DatosCertificado) =>
      `Certifico que ${d.nombre}, RUT ${d.rut}, fue evaluado(a) el ${d.fecha} y requiere reposo por __ días a contar de esa fecha.\n\n${CIERRE}`,
  },
  {
    id: "actividad-fisica",
    nombre: "Apto para actividad física",
    texto: (d: DatosCertificado) =>
      `Certifico haber evaluado el ${d.fecha} a ${d.nombre}, RUT ${d.rut}, quien no presenta contraindicaciones para realizar actividad física.\n\n${CIERRE}`,
  },
  {
    id: "tratamiento",
    nombre: "En control y tratamiento",
    texto: (d: DatosCertificado) =>
      `Certifico que ${d.nombre}, RUT ${d.rut}, se encuentra en control y tratamiento en esta consulta por __, desde __.\n\n${CIERRE}`,
  },
  {
    id: "libre",
    nombre: "Texto libre",
    texto: () => "",
  },
] as const;

export type IdPlantillaCertificado = (typeof PLANTILLAS_CERTIFICADO)[number]["id"];

/** Quedan espacios «__» sin completar en el texto. */
export function faltaCompletar(texto: string): boolean {
  return /_{2,}/.test(texto);
}
