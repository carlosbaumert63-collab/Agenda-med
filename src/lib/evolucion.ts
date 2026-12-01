/** Evolución del paciente: plantilla del examen físico y diagnósticos sugeridos. */

/** Plantillas que la app sugiere según la especialidad (el médico puede cambiarlas en «Consulta»). */
const SUGERENCIAS: Record<string, string> = {
  Reumatología: [
    "Articulaciones dolorosas (NAD 28): ",
    "Articulaciones inflamadas (NAT 28): ",
    "EVA dolor (0-10): ",
    "Rigidez matinal (minutos): ",
    "Evaluación global del paciente (0-10): ",
    "Piel y fanéreos: ",
    "Otros hallazgos: ",
  ].join("\n"),
};

export function sugerenciaExamen(especialidad: string | null | undefined): string {
  return (especialidad && SUGERENCIAS[especialidad]) || "";
}

/**
 * Plantilla que se usa en la evolución: la guardada por el médico o, si nunca
 * la guardó (null), la sugerida para su especialidad. Guardada vacía = sin plantilla.
 */
export function plantillaEfectiva(guardada: string | null | undefined, especialidad: string | null | undefined): string {
  return guardada ?? sugerenciaExamen(especialidad);
}

/** Si el examen físico quedó igual que la plantilla (sin completar), no se guarda. */
export function limpiarExamen(texto: string, plantilla: string): string | null {
  const t = texto.trim();
  if (!t) return null;
  const normalizar = (s: string) => s.replace(/\r\n/g, "\n").replace(/[ \t]+$/gm, "").trim();
  if (plantilla && normalizar(t) === normalizar(plantilla)) return null;
  return t;
}

export const DIAGNOSTICOS_FRECUENTES = [
  "Artritis reumatoide",
  "Artrosis",
  "Gota",
  "Hiperuricemia",
  "Lupus eritematoso sistémico",
  "Espondiloartritis axial",
  "Artritis psoriática",
  "Polimialgia reumática",
  "Arteritis de células gigantes",
  "Síndrome de Sjögren",
  "Esclerosis sistémica",
  "Vasculitis",
  "Fibromialgia",
  "Osteoporosis",
  "Tendinopatía",
  "Lumbago mecánico",
];

/**
 * Diagnósticos para el autocompletado: primero los del paciente (ficha y
 * evoluciones anteriores), luego los frecuentes. Sin repetir.
 */
export function sugerenciasDiagnostico(delPaciente: (string | null | undefined)[]): string[] {
  const vistos = new Set<string>();
  const lista: string[] = [];
  const agregar = (d: string) => {
    const limpio = d.trim().replace(/[.;,]+$/, "");
    const clave = limpio.toLowerCase();
    if (limpio && limpio.length <= 120 && !vistos.has(clave)) {
      vistos.add(clave);
      lista.push(limpio);
    }
  };
  for (const texto of delPaciente) {
    for (const linea of (texto ?? "").split(/\n/)) agregar(linea);
  }
  for (const d of DIAGNOSTICOS_FRECUENTES) agregar(d);
  return lista;
}
