/** Preferencia de tema guardada en este dispositivo. */
export type PreferenciaTema = "claro" | "oscuro" | "auto";

export const CLAVE_TEMA = "agenda-med-tema";

/**
 * Script que corre en <head> antes de pintar: aplica el tema guardado y, en
 * modo automático, sigue el modo claro/oscuro del teléfono o computador.
 */
export const SCRIPT_TEMA = `(function(){try{var d=document.documentElement,m=window.matchMedia("(prefers-color-scheme: dark)");function a(){var p=localStorage.getItem("${CLAVE_TEMA}")||"claro";d.setAttribute("data-theme",p==="oscuro"||(p==="auto"&&m.matches)?"dark":"light")}a();m.addEventListener("change",a);window.addEventListener("agenda-med-tema",a)}catch(e){}})()`;

export function leerPreferencia(): PreferenciaTema {
  try {
    const v = localStorage.getItem(CLAVE_TEMA);
    return v === "oscuro" || v === "auto" ? v : "claro";
  } catch {
    return "claro";
  }
}

export function guardarPreferencia(p: PreferenciaTema) {
  try {
    localStorage.setItem(CLAVE_TEMA, p);
  } catch {
    // Sin almacenamiento (modo privado): igual se aplica en esta visita.
  }
  const aplicar = () => {
    window.dispatchEvent(new Event("agenda-med-tema"));
    if (p !== "auto") document.documentElement.setAttribute("data-theme", p === "oscuro" ? "dark" : "light");
  };
  const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (document.startViewTransition && !sinMovimiento) document.startViewTransition(aplicar);
  else aplicar();
}
