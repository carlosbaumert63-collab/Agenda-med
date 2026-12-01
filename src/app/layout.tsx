import type { Metadata, Viewport } from "next";
import { SCRIPT_TEMA } from "@/lib/tema";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Agenda Med",
    template: "%s · Agenda Med",
  },
  description: "Agenda personal para médicos: pacientes, controles, recetas y recordatorios.",
  applicationName: "Agenda Med",
  appleWebApp: {
    capable: true,
    title: "Agenda Med",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  // Versión de prueba: que los buscadores no la muestren.
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#17737a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CL" data-theme="light" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Aplica el tema guardado antes de pintar, para que no parpadee. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
