/** "Pérez 12.345" -> ["perez", "12345"]: mismo formato que la columna pacientes.busqueda. */
export function palabrasDeBusqueda(q: string): string[] {
  return q
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\./g, "")
    .split(/\s+/)
    .map((p) => p.replace(/[^a-z0-9-]/g, ""))
    .filter(Boolean)
    .slice(0, 5);
}
