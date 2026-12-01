/**
 * Colores de las citas. El orden es fijo (paleta categórica validada) y cada
 * color puede tener un nombre definido por el médico en «Consulta»
 * (por ejemplo, verde = «Primera consulta»).
 */
export const COLORES_CITA = [
  { clave: "azul", nombre: "Azul" },
  { clave: "naranjo", nombre: "Naranjo" },
  { clave: "turquesa", nombre: "Turquesa" },
  { clave: "amarillo", nombre: "Amarillo" },
  { clave: "rosado", nombre: "Rosado" },
  { clave: "verde", nombre: "Verde" },
  { clave: "violeta", nombre: "Violeta" },
  { clave: "rojo", nombre: "Rojo" },
] as const;

export type ColorCita = (typeof COLORES_CITA)[number]["clave"];

export function esColor(v: unknown): v is ColorCita {
  return COLORES_CITA.some((c) => c.clave === v);
}

/**
 * Clases de Tailwind de cada color (escritas completas para que Tailwind las
 * genere). Sin color, la cita usa el color de la app.
 */
export const CLASES_COLOR: Record<ColorCita | "ninguno", { borde: string; fondo: string; punto: string }> = {
  azul: { borde: "border-cita-azul", fondo: "bg-cita-azul/15", punto: "bg-cita-azul" },
  naranjo: { borde: "border-cita-naranjo", fondo: "bg-cita-naranjo/15", punto: "bg-cita-naranjo" },
  turquesa: { borde: "border-cita-turquesa", fondo: "bg-cita-turquesa/15", punto: "bg-cita-turquesa" },
  amarillo: { borde: "border-cita-amarillo", fondo: "bg-cita-amarillo/15", punto: "bg-cita-amarillo" },
  rosado: { borde: "border-cita-rosado", fondo: "bg-cita-rosado/15", punto: "bg-cita-rosado" },
  verde: { borde: "border-cita-verde", fondo: "bg-cita-verde/15", punto: "bg-cita-verde" },
  violeta: { borde: "border-cita-violeta", fondo: "bg-cita-violeta/15", punto: "bg-cita-violeta" },
  rojo: { borde: "border-cita-rojo", fondo: "bg-cita-rojo/15", punto: "bg-cita-rojo" },
  ninguno: { borde: "border-marca-500", fondo: "bg-marca-50", punto: "bg-marca-500" },
};

export function clasesColor(color: string | null | undefined) {
  return CLASES_COLOR[esColor(color) ? color : "ninguno"];
}

export type Etiquetas = Partial<Record<ColorCita, string>>;

/** Lee los nombres de los colores guardados en la consulta (ignora lo que no sea válido). */
export function leerEtiquetas(json: unknown): Etiquetas {
  const etiquetas: Etiquetas = {};
  if (!json || typeof json !== "object" || Array.isArray(json)) return etiquetas;
  for (const [clave, valor] of Object.entries(json)) {
    if (esColor(clave) && typeof valor === "string" && valor.trim()) {
      etiquetas[clave] = valor.trim().slice(0, 40);
    }
  }
  return etiquetas;
}

/** Nombre que se muestra para un color: el que eligió el médico o el del color. */
export function nombreColor(color: string | null | undefined, etiquetas: Etiquetas): string | null {
  if (!esColor(color)) return null;
  return etiquetas[color] ?? COLORES_CITA.find((c) => c.clave === color)!.nombre;
}
