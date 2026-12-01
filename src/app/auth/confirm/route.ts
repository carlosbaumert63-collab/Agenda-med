import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Solo rutas internas, para no redirigir a sitios externos. */
function destinoSeguro(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/pacientes";
}

/**
 * Destino del enlace del correo de confirmación de Supabase.
 * Acepta el formato con token_hash y el formato con code (PKCE).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const tipo = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const destino = destinoSeguro(searchParams.get("next"));

  const supabase = await createClient();
  let resultado: "ok" | "confirmado" | "error" = "error";

  if (tokenHash && tipo) {
    const { error } = await supabase.auth.verifyOtp({ type: tipo, token_hash: tokenHash });
    resultado = error ? "error" : "ok";
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    // Supabase solo entrega un "code" después de confirmar el correo. Si el
    // intercambio falla es porque el enlace se abrió en otro navegador o
    // dispositivo: el correo ya quedó confirmado, solo falta iniciar sesión.
    resultado = error ? "confirmado" : "ok";
  }

  const url = request.nextUrl.clone();
  url.search = "";
  if (resultado === "ok") {
    url.pathname = destino;
  } else {
    url.pathname = "/login";
    url.searchParams.set(resultado === "confirmado" ? "aviso" : "error", resultado === "confirmado" ? "confirmado" : "enlace");
  }
  return NextResponse.redirect(url);
}
