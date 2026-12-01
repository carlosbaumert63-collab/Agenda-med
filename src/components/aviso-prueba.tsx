/** Franja que indica que la app está en versión de prueba (no es un lanzamiento oficial). */
export function AvisoPrueba() {
  return (
    <p className="border-b border-amber-200 bg-amber-50 px-4 py-1 text-center text-xs font-semibold text-amber-800">
      Versión de prueba
    </p>
  );
}
