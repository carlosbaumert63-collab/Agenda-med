/**
 * Planes y precios de Agenda Med (pesos chilenos, IVA incluido).
 * Para cambiar un precio basta con editar este archivo: la página /precios
 * se arma con estos valores.
 */

export type Plan = {
  id: "consulta" | "especialista";
  nombre: string;
  /** Precio mensual con IVA. */
  mensual: number;
  resumen: string;
  incluye: string[];
  /** Texto que va antes de la lista (ej. «Todo lo de Consulta, más:»). */
  intro?: string;
  destacado?: boolean;
};

export const PLANES: Plan[] = [
  {
    id: "consulta",
    nombre: "Consulta",
    mensual: 19990,
    resumen: "Para ordenar la agenda y no perder controles.",
    incluye: [
      "Agenda por día, semana, mes y año, con horario y colores",
      "Pacientes ilimitados, con búsqueda por nombre o RUT",
      "Controles: quién debe volver y con qué exámenes",
      "Recordatorios automáticos por correo",
      "Cuenta para tu secretaria incluida",
      "Verificación en dos pasos y respaldo en Excel",
    ],
  },
  {
    id: "especialista",
    nombre: "Especialista",
    mensual: 29990,
    resumen: "La consulta completa: ficha, recetas y resultados.",
    intro: "Todo lo de Consulta, más:",
    incluye: [
      "Evolución del paciente con plantilla de examen físico",
      "Recetas y órdenes de exámenes en PDF, con tu firma",
      "Recetas por vencer y exámenes sugeridos por medicamento",
      "Resultados de exámenes con gráficos de evolución",
      "Perfil en el buscador: tus pacientes te piden hora en línea",
    ],
    destacado: true,
  },
];

/** Centros médicos (varios médicos en una misma consulta): próximamente. */
export const CENTRO_MEDICO = { porMedico: 24990, desde: 3 };

export const EXTRAS = [
  {
    nombre: "Puesta en marcha",
    precio: 39990,
    unidad: "pago único",
    detalle: "Traspasamos tus pacientes desde Excel u otro sistema y te enseñamos a usar la app.",
    proximamente: false,
  },
  {
    nombre: "Recordatorios por WhatsApp",
    precio: 5000,
    unidad: "al mes",
    detalle: "Además del correo, el paciente recibe el aviso de su control por WhatsApp.",
    proximamente: true,
  },
];

/** Pagando el año completo se regalan estos meses. */
export const MESES_GRATIS_ANUAL = 2;
export const DIAS_PRUEBA = 30;
/** Descuento de por vida para los primeros médicos. */
export const DESCUENTO_FUNDADOR = 0.4;
export const CUPOS_FUNDADOR = 10;

/** Total a pagar por un año (se regalan MESES_GRATIS_ANUAL meses). */
export function precioAnual(mensual: number): number {
  return mensual * (12 - MESES_GRATIS_ANUAL);
}

/** Lo que equivale al mes pagando el año completo (redondeado al peso). */
export function mensualConPagoAnual(mensual: number): number {
  return Math.round(precioAnual(mensual) / 12);
}

/** Precio fundador mensual, redondeado hacia abajo a la decena terminada en 90 (ej. 17.990). */
export function precioFundador(mensual: number): number {
  const conDescuento = mensual * (1 - DESCUENTO_FUNDADOR);
  return Math.floor((conDescuento + 10) / 1000) * 1000 - 10;
}
