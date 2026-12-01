import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Agenda Med",
    short_name: "Agenda Med",
    description: "Agenda personal para médicos: pacientes, controles, recetas y recordatorios.",
    lang: "es-CL",
    start_url: "/pacientes",
    scope: "/",
    display: "standalone",
    background_color: "#f4f7f8",
    theme_color: "#17737a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
