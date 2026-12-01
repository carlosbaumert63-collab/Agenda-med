import { describe, expect, it } from "vitest";
import { explicarErrorResend } from "./errores";

describe("errores de Resend en español", () => {
  it("modo prueba: indica a qué correo sí se puede enviar", () => {
    const m = explicarErrorResend(403, {
      name: "validation_error",
      message:
        "You can only send testing emails to your own email address (dueno@ejemplo.cl). To send emails to other recipients, please verify a domain at resend.com/domains, and change the `from` address to an email using this domain.",
    });
    expect(m).toContain("modo prueba");
    expect(m).toContain("(dueno@ejemplo.cl)");
  });

  it("llave inválida", () => {
    expect(explicarErrorResend(403, { name: "invalid_api_key", message: "API key is invalid" })).toContain(
      "La llave de Resend no es válida",
    );
    expect(explicarErrorResend(401, { name: "missing_api_key", message: "Missing API key" })).toContain(
      "La llave de Resend no es válida",
    );
  });

  it("límites y caídas", () => {
    expect(explicarErrorResend(429, { name: "rate_limit_exceeded" })).toContain("Demasiados envíos");
    expect(explicarErrorResend(429, { name: "daily_quota_exceeded" })).toContain("límite de correos");
    expect(explicarErrorResend(502, {})).toContain("no está respondiendo");
  });

  it("dominio sin verificar", () => {
    expect(
      explicarErrorResend(403, { name: "validation_error", message: "The ejemplo.cl domain is not verified." }),
    ).toContain("dominio aún no está verificado");
  });
});
