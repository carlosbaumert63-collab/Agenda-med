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

/** Exámenes con valor numérico para seguir en el tiempo, con su unidad habitual. */
export const EXAMENES_CON_VALOR: { nombre: string; unidad: string }[] = [
  { nombre: "Hemoglobina", unidad: "g/dL" },
  { nombre: "Leucocitos", unidad: "/mm³" },
  { nombre: "Neutrófilos", unidad: "/mm³" },
  { nombre: "Linfocitos", unidad: "/mm³" },
  { nombre: "Plaquetas", unidad: "/mm³" },
  { nombre: "VHS", unidad: "mm/h" },
  { nombre: "PCR", unidad: "mg/L" },
  { nombre: "GOT (AST)", unidad: "U/L" },
  { nombre: "GPT (ALT)", unidad: "U/L" },
  { nombre: "Fosfatasa alcalina", unidad: "U/L" },
  { nombre: "Creatinina", unidad: "mg/dL" },
  { nombre: "Ácido úrico", unidad: "mg/dL" },
  { nombre: "Glicemia", unidad: "mg/dL" },
  { nombre: "Colesterol total", unidad: "mg/dL" },
  { nombre: "LDL", unidad: "mg/dL" },
  { nombre: "Vitamina D", unidad: "ng/mL" },
  { nombre: "CK", unidad: "U/L" },
  { nombre: "C3", unidad: "mg/dL" },
  { nombre: "C4", unidad: "mg/dL" },
];

/** Escribe un número a la chilena: coma decimal y punto de miles, sin ceros de sobra. */
export function formatearValor(valor: number): string {
  return new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2 }).format(valor);
}

/** Lee un número escrito con coma o punto decimal ("12,5", "12.5", "150.000" → miles). */
export function leerValor(texto: string): number | null {
  const limpio = texto.trim().replace(/\s/g, "");
  if (!limpio) return null;
  let normal = limpio;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(limpio)) normal = limpio.replace(/\./g, "").replace(",", ".");
  else normal = limpio.replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(normal)) return null;
  const n = Number(normal);
  return Number.isFinite(n) && Math.abs(n) < 1e9 ? n : null;
}

/** Marcas "limpias" para un eje (3 a 5 valores redondos que cubren el rango). */
export function marcasEje(minimo: number, maximo: number, cantidad = 4): number[] {
  if (minimo === maximo) {
    const margen = Math.abs(minimo) * 0.1 || 1;
    minimo -= margen;
    maximo += margen;
  }
  const crudo = (maximo - minimo) / (cantidad - 1);
  const potencia = 10 ** Math.floor(Math.log10(crudo));
  const paso = [1, 2, 2.5, 5, 10].map((f) => f * potencia).find((p) => p >= crudo) ?? 10 * potencia;
  const inicio = Math.floor(minimo / paso) * paso;
  const marcas: number[] = [];
  for (let v = inicio; v <= maximo + paso * 0.001; v += paso) marcas.push(Number(v.toFixed(10)));
  if (marcas[marcas.length - 1] < maximo) marcas.push(Number((inicio + paso * marcas.length).toFixed(10)));
  return marcas;
}

export type FilaResultado = { id: string; fecha: string; examen: string; valor: number; unidad: string | null };
export type GrupoResultados = {
  clave: string;
  examen: string;
  unidad: string | null;
  puntos: FilaResultado[];
  ultimo: FilaResultado;
  anterior: FilaResultado | null;
};

const claveExamen = (nombre: string) =>
  nombre
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Agrupa los resultados por examen (sin importar mayúsculas ni tildes), el más reciente primero. */
export function agruparResultados(filas: FilaResultado[]): GrupoResultados[] {
  const grupos = new Map<string, FilaResultado[]>();
  for (const f of filas) {
    const clave = claveExamen(f.examen);
    grupos.set(clave, [...(grupos.get(clave) ?? []), f]);
  }
  return [...grupos.entries()]
    .map(([clave, lista]) => {
      const puntos = [...lista].sort((a, b) => a.fecha.localeCompare(b.fecha));
      const ultimo = puntos[puntos.length - 1];
      return {
        clave,
        examen: ultimo.examen,
        unidad: ultimo.unidad,
        puntos,
        ultimo,
        anterior: puntos.length > 1 ? puntos[puntos.length - 2] : null,
      };
    })
    .sort((a, b) => b.ultimo.fecha.localeCompare(a.ultimo.fecha) || a.examen.localeCompare(b.examen));
}
