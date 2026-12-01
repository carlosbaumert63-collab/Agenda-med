/** Cálculos del horario de la agenda (posiciones de las citas por hora). */

export type Bloque = { id: string; inicioMin: number; duracion: number };

/** "13:45" -> 825 */
export function aMinutos(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/** 825 -> "13:45" */
export function aHora(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Horas que muestra el horario: por defecto de 8:00 a 20:00, ampliado si
 * alguna cita empieza antes o termina después.
 */
export function rangoHoras(bloques: Bloque[], base = { desde: 8, hasta: 20 }) {
  let desde = base.desde;
  let hasta = base.hasta;
  for (const b of bloques) {
    desde = Math.min(desde, Math.floor(b.inicioMin / 60));
    hasta = Math.max(hasta, Math.ceil((b.inicioMin + b.duracion) / 60));
  }
  return { desde: Math.max(0, desde), hasta: Math.min(24, hasta) };
}

/**
 * Reparte las citas que se superponen en columnas, una al lado de la otra.
 * Devuelve, para cada cita, su columna y cuántas columnas tiene su grupo.
 */
export function distribuir(bloques: Bloque[]): Map<string, { columna: number; columnas: number }> {
  const ordenados = [...bloques].sort((a, b) => a.inicioMin - b.inicioMin || b.duracion - a.duracion);
  const resultado = new Map<string, { columna: number; columnas: number }>();
  let grupo: { id: string; columna: number }[] = [];
  let finGrupo = -1;
  let finColumnas: number[] = [];

  const cerrarGrupo = () => {
    const columnas = finColumnas.length;
    for (const g of grupo) resultado.set(g.id, { columna: g.columna, columnas });
    grupo = [];
    finColumnas = [];
  };

  for (const b of ordenados) {
    const fin = b.inicioMin + b.duracion;
    if (grupo.length && b.inicioMin >= finGrupo) cerrarGrupo();
    let columna = finColumnas.findIndex((f) => f <= b.inicioMin);
    if (columna === -1) {
      columna = finColumnas.length;
      finColumnas.push(fin);
    } else {
      finColumnas[columna] = fin;
    }
    grupo.push({ id: b.id, columna });
    finGrupo = Math.max(finGrupo, fin);
  }
  if (grupo.length) cerrarGrupo();
  return resultado;
}
