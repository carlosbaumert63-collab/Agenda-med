/** El enlace del correo son 24 bytes al azar en base64url (32 caracteres). */
export function esEnlaceValido(enlace: string): boolean {
  return /^[A-Za-z0-9_-]{20,100}$/.test(enlace);
}
