import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Rutas que se pueden ver sin haber iniciado sesión.
// /api/recordatorios se protege con su propio token (CRON_SECRET).
const RUTAS_PUBLICAS = [
  "/login",
  "/registro",
  "/precios",
  "/terminos",
  "/privacidad",
  "/confirmar",
  "/auth",
  "/api/recordatorios",
];

function esPublica(pathname: string) {
  return RUTAS_PUBLICAS.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

/** Dirección anterior de la app; quien entre por ella pasa al dominio propio. */
const HOST_ANTIGUO = "agenda-med.vercel.app";

function dominioNuevo(request: NextRequest): URL | null {
  const sitio = process.env.NEXT_PUBLIC_SITE_URL;
  const { pathname, search } = request.nextUrl;
  if (!sitio || request.headers.get("host") !== HOST_ANTIGUO || pathname.startsWith("/api/")) return null;
  const destino = new URL(pathname + search, sitio);
  return destino.host === HOST_ANTIGUO ? null : destino;
}

/**
 * Renueva la sesión de Supabase en cada navegación y hace una revisión
 * optimista del login. La autorización real la hacen las políticas RLS
 * de la base de datos y cada Server Action.
 */
export async function proxy(request: NextRequest) {
  // La dirección antigua lleva a la nueva (mismo camino). /api queda igual
  // porque la tarea diaria de Vercel llama a esa dirección y no sigue redirecciones.
  const destino = dominioNuevo(request);
  if (destino) return NextResponse.redirect(destino, 308);

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // No poner código entre createServerClient y getClaims().
  const { data } = await supabase.auth.getClaims();
  const conSesion = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  const redirigir = (destino: string) => {
    const url = request.nextUrl.clone();
    url.pathname = destino;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  if (!conSesion && !esPublica(pathname)) return redirigir("/login");

  if (conSesion && (pathname === "/" || pathname === "/login" || pathname === "/registro")) {
    // Solo para elegir la pantalla de inicio; los permisos los revisa cada página.
    const esPaciente = (data?.claims?.user_metadata as { modo?: string } | undefined)?.modo === "paciente";
    return redirigir(esPaciente ? "/portal" : "/agenda");
  }

  return response;
}

export const config = {
  matcher: [
    // Todo excepto archivos estáticos, imágenes, iconos y manifest.
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|robots.txt|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
