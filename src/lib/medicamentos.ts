import { z } from "zod";

/**
 * Medicamentos frecuentes en reumatología, con una indicación de ejemplo.
 * Son solo sugerencias para escribir más rápido: el médico las completa
 * (los "__" marcan lo que debe llenar) y puede escribir cualquier otro.
 */
export const CATALOGO_MEDICAMENTOS: { nombre: string; indicacion: string }[] = [
  { nombre: "Metotrexato 2,5 mg comprimidos", indicacion: "Tomar __ comprimidos una vez por semana, el mismo día" },
  { nombre: "Ácido fólico 1 mg comprimidos", indicacion: "1 comprimido al día, excepto el día del metotrexato" },
  { nombre: "Ácido fólico 5 mg comprimidos", indicacion: "1 comprimido a la semana, al día siguiente del metotrexato" },
  { nombre: "Hidroxicloroquina 200 mg comprimidos", indicacion: "1 comprimido al día con comida" },
  { nombre: "Leflunomida 20 mg comprimidos", indicacion: "1 comprimido al día" },
  { nombre: "Sulfasalazina 500 mg comprimidos", indicacion: "__ comprimidos cada 12 horas con comida" },
  { nombre: "Prednisona 5 mg comprimidos", indicacion: "__ comprimido(s) al día en la mañana" },
  { nombre: "Azatioprina 50 mg comprimidos", indicacion: "__ comprimido(s) al día" },
  { nombre: "Micofenolato mofetil 500 mg comprimidos", indicacion: "__ comprimidos cada 12 horas" },
  { nombre: "Tofacitinib 5 mg comprimidos", indicacion: "1 comprimido cada 12 horas" },
  { nombre: "Colchicina 0,5 mg comprimidos", indicacion: "1 comprimido al día" },
  { nombre: "Alopurinol 100 mg comprimidos", indicacion: "__ comprimido(s) al día" },
  { nombre: "Alopurinol 300 mg comprimidos", indicacion: "1 comprimido al día" },
  { nombre: "Febuxostat 80 mg comprimidos", indicacion: "1 comprimido al día" },
  { nombre: "Naproxeno 550 mg comprimidos", indicacion: "1 comprimido cada 12 horas con comida, por __ días" },
  { nombre: "Celecoxib 200 mg cápsulas", indicacion: "1 cápsula al día con comida, por __ días" },
  { nombre: "Paracetamol 500 mg comprimidos", indicacion: "1 a 2 comprimidos cada 8 horas si hay dolor" },
  { nombre: "Omeprazol 20 mg cápsulas", indicacion: "1 cápsula al día en ayunas" },
  { nombre: "Calcio + vitamina D comprimidos", indicacion: "1 comprimido al día con comida" },
  { nombre: "Adalimumab 40 mg jeringa prellenada", indicacion: "1 inyección subcutánea cada 14 días" },
  { nombre: "Etanercept 50 mg jeringa prellenada", indicacion: "1 inyección subcutánea a la semana" },
];

export const VIGENCIAS_MESES = [1, 2, 3, 6, 12] as const;

export const itemReceta = z.object({
  medicamento: z.string().trim().min(1, "Escribe el medicamento").max(150, "Máximo 150 caracteres"),
  indicacion: z.string().trim().min(1, "Escribe la indicación").max(400, "Máximo 400 caracteres"),
  cantidad: z.string().trim().max(80, "Máximo 80 caracteres").default(""),
});
export type ItemReceta = z.output<typeof itemReceta>;

/** Lee los medicamentos guardados en la receta (JSON) de forma segura. */
export function leerItems(valor: unknown): ItemReceta[] {
  const r = z.array(itemReceta).safeParse(valor);
  return r.success ? r.data : [];
}

/** Minúsculas y sin tildes, para comparar nombres. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export type Plantilla = { medicamento: string; examenes: string; cada_meses: number };

/** Plantillas cuyo medicamento aparece en alguno de los medicamentos recetados. */
export function plantillasQueAplican(items: { medicamento: string }[], plantillas: Plantilla[]): Plantilla[] {
  const recetados = items.map((i) => normalizar(i.medicamento));
  return plantillas.filter((p) => {
    const nombre = normalizar(p.medicamento);
    return nombre.length > 0 && recetados.some((r) => r.includes(nombre));
  });
}

/**
 * Une listas de exámenes separadas por comas, sin repetir (sin importar
 * mayúsculas ni tildes) y respetando el orden en que aparecen.
 */
export function unirExamenes(...listas: (string | null | undefined)[]): string {
  const vistos = new Set<string>();
  const resultado: string[] = [];
  for (const lista of listas) {
    for (const parte of (lista ?? "").split(/[,;\n]/)) {
      const examen = parte.trim().replace(/\.$/, "");
      if (!examen) continue;
      const clave = normalizar(examen);
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      resultado.push(examen);
    }
  }
  return resultado.join(", ");
}
