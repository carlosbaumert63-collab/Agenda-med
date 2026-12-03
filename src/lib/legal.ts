/**
 * Datos de los documentos legales. Antes del lanzamiento hay que completar el
 * responsable (persona o empresa que ofrece Agenda Med) y que un abogado revise
 * los textos de /terminos y /privacidad.
 */

/** Versión vigente de los Términos y la Política de privacidad (se guarda al registrarse). */
export const VERSION_LEGAL = "2026-12-02";
export const VIGENTE_DESDE = "2 de diciembre de 2026";

/** Quién ofrece Agenda Med. Mientras sea null, las páginas dicen que se completará antes del lanzamiento. */
export const RESPONSABLE: {
  nombre: string | null;
  rut: string | null;
  correo: string | null;
  domicilio: string | null;
} = {
  nombre: null,
  rut: null,
  correo: null,
  domicilio: null,
};

/** Proveedores que tratan datos por encargo de Agenda Med. */
export const PROVEEDORES = [
  { nombre: "Supabase", para: "Base de datos e inicio de sesión", donde: "São Paulo, Brasil" },
  { nombre: "Vercel", para: "Funcionamiento de la aplicación web", donde: "Estados Unidos" },
  { nombre: "Resend", para: "Envío de correos (recordatorios y avisos)", donde: "Estados Unidos" },
];
