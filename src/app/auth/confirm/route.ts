import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Solo rutas internas, para no redirigir a sitios externos. */
function destinoSeguro(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/pacientes";
}

/**
 * Destino del enlace del correo de confirmación de Supabase.
 * Acepta el formato con token_hash (recomendado) y el formato con code (PKCE).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const tipo = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const destino = destinoSeguro(searchParams.get("next"));

  const supabase = await createClient();
  let ok = false;

  if (tokenHash && tipo) {
    const { error } = await supabase.auth.verifyOtp({ type: tipo, token_hash: tokenHash });
    ok = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  const url = request.nextUrl.clone();
  url.search = "";
  url.pathname = ok ? destino : "/login";
  if (!ok) url.searchParams.set("error", "enlace");
  return NextResponse.redirect(url);
}
