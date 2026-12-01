import type { MetadataRoute } from "next";

// Versión de prueba: no indexar el sitio.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
