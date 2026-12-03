/**
 * Antecedentes de la ficha clínica, por tipo. Una vez registrados se muestran
 * siempre arriba de la ficha, antes de la evolución.
 */

export type CampoAntecedente =
  | "diagnosticos"
  | "morbidos"
  | "quirurgicos"
  | "gineco_obstetricos"
  | "familiares"
  | "laborales"
  | "antecedentes";

export type CampoHabito = "tabaco" | "alcohol" | "drogas";

export type FichaAntecedentes = Partial<Record<CampoAntecedente | CampoHabito | "alergias", string | null>>;

type Definicion<C> = { campo: C; titulo: string; placeholder: string; max: number };

/** En el orden en que se muestran. «antecedentes» (la columna antigua) queda como «Otros». */
export const CAMPOS_ANTECEDENTES: readonly Definicion<CampoAntecedente>[] = [
  {
    campo: "diagnosticos",
    titulo: "Diagnósticos",
    placeholder: "Ej: Artritis reumatoide seropositiva (2019)",
    max: 5000,
  },
  {
    campo: "morbidos",
    titulo: "Mórbidos",
    placeholder: "Patologías previas. Ej: Hipertensión arterial, diabetes tipo 2",
    max: 5000,
  },
  {
    campo: "quirurgicos",
    titulo: "Quirúrgicos",
    placeholder: "Cirugías previas. Ej: Colecistectomía (2015)",
    max: 5000,
  },
  {
    campo: "gineco_obstetricos",
    titulo: "Gineco-obstétricos",
    placeholder: "Ej: G2 P2 A0, menopausia a los 50 años",
    max: 3000,
  },
  {
    campo: "familiares",
    titulo: "Familiares",
    placeholder: "Ej: Madre con artritis reumatoide",
    max: 3000,
  },
  {
    campo: "laborales",
    titulo: "Laborales",
    placeholder: "Ocupación y exposiciones. Ej: Profesora",
    max: 3000,
  },
  {
    campo: "antecedentes",
    titulo: "Otros",
    placeholder: "Medicamentos de uso habitual, vacunas, otros",
    max: 10000,
  },
];

export const CAMPOS_HABITOS: readonly Definicion<CampoHabito>[] = [
  { campo: "tabaco", titulo: "Tabaco", placeholder: "Ej: No fuma", max: 300 },
  { campo: "alcohol", titulo: "Alcohol", placeholder: "Ej: Ocasional", max: 300 },
  { campo: "drogas", titulo: "Drogas", placeholder: "Ej: Niega", max: 300 },
];

const lleno = (v: string | null | undefined): v is string => Boolean(v?.trim());

/** Los gineco-obstétricos se piden solo cuando corresponden (no en hombres), salvo que ya tengan algo. */
export function correspondeGineco(sexo: string | null | undefined, valor: string | null | undefined): boolean {
  return sexo !== "M" || lleno(valor);
}

export type Registrado = { campo: CampoAntecedente | "habitos"; titulo: string; texto: string };

/** Antecedentes con contenido, en orden. Los hábitos van juntos en una línea. */
export function antecedentesRegistrados(ficha: FichaAntecedentes | null | undefined): Registrado[] {
  if (!ficha) return [];
  const lista: Registrado[] = [];
  for (const d of CAMPOS_ANTECEDENTES) {
    if (d.campo === "antecedentes") continue;
    const v = ficha[d.campo];
    if (lleno(v)) lista.push({ campo: d.campo, titulo: d.titulo, texto: v.trim() });
  }
  const habitos = CAMPOS_HABITOS.filter((h) => lleno(ficha[h.campo])).map(
    (h) => `${h.titulo}: ${ficha[h.campo]!.trim()}`,
  );
  if (habitos.length) lista.push({ campo: "habitos", titulo: "Hábitos", texto: habitos.join(" · ") });
  if (lleno(ficha.antecedentes)) lista.push({ campo: "antecedentes", titulo: "Otros", texto: ficha.antecedentes.trim() });
  return lista;
}

/** Tipos de antecedentes que aún no se registran (para recordarlos). */
export function antecedentesFaltantes(ficha: FichaAntecedentes | null | undefined, sexo: string | null | undefined): string[] {
  const f = ficha ?? {};
  const faltan: string[] = [];
  for (const d of CAMPOS_ANTECEDENTES) {
    if (d.campo === "diagnosticos" || d.campo === "antecedentes") continue;
    if (d.campo === "gineco_obstetricos" && !correspondeGineco(sexo, f[d.campo])) continue;
    if (!lleno(f[d.campo])) faltan.push(d.titulo);
  }
  if (!CAMPOS_HABITOS.some((h) => lleno(f[h.campo]))) faltan.push("Hábitos");
  return faltan;
}
