/** Exámenes frecuentes en reumatología, para agregar con un toque a una orden. */
export const EXAMENES_FRECUENTES = [
  "Hemograma",
  "VHS",
  "PCR",
  "Perfil hepático",
  "Creatinina",
  "Orina completa",
  "Perfil lipídico",
  "Glicemia",
  "Ácido úrico",
  "Factor reumatoide",
  "Anti-CCP",
  "ANA (anticuerpos antinucleares)",
  "Complemento C3 y C4",
  "Vitamina D",
  "TSH",
  "Calcio y fósforo",
  "Radiografía de manos y pies",
  "Densitometría ósea",
] as const;

/** Convierte un texto con exámenes (separados por coma, punto y coma o línea) en lista. */
export function listaDeExamenes(texto: string | null | undefined): string[] {
  return (texto ?? "")
    .split(/[,;\n]/)
    .map((e) => e.trim().replace(/\.$/, ""))
    .filter(Boolean)
    .map((e) => e.charAt(0).toUpperCase() + e.slice(1));
}
