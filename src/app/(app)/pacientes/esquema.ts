import { z } from "zod";
import { hoyEnChile } from "@/lib/fechas";
import { normalizarRut } from "@/lib/rut";

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((v) => (v === "" ? null : v));

export const PREVISIONES = ["Fonasa", "Isapre", "Particular", "Otra"] as const;

export const esquemaPaciente = z
  .object({
    rut: z
      .string()
      .trim()
      .min(1, "Escribe el RUT")
      .transform((v, ctx) => {
        const rut = normalizarRut(v);
        if (!rut) {
          ctx.addIssue({ code: "custom", message: "RUT no válido. Revisa el número y el dígito verificador." });
          return z.NEVER;
        }
        return rut;
      }),
    nombres: z.string().trim().min(1, "Escribe los nombres").max(100),
    apellidos: z.string().trim().min(1, "Escribe los apellidos").max(100),
    fecha_nacimiento: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Fecha no válida")
      .refine((v) => v === "" || (v > "1900-01-01" && v <= hoyEnChile()), "Fecha no válida")
      .transform((v) => (v === "" ? null : v)),
    sexo: z
      .enum(["", "F", "M", "X"], { message: "Opción no válida" })
      .transform((v) => (v === "" ? null : v)),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254)
      .refine((v) => v === "" || z.email().safeParse(v).success, "Correo no válido")
      .transform((v) => (v === "" ? null : v)),
    telefono: textoOpcional(30),
    direccion: textoOpcional(200),
    comuna: textoOpcional(80),
    prevision: z
      .enum(["", ...PREVISIONES], { message: "Opción no válida" })
      .transform((v) => (v === "" ? null : v)),
    acepta_recordatorios: z
      .literal("on")
      .optional()
      .transform((v) => v === "on"),
  })
  .refine((d) => !d.acepta_recordatorios || d.email, {
    path: ["email"],
    message: "Para enviar recordatorios se necesita el correo del paciente",
  });

export type DatosPaciente = z.output<typeof esquemaPaciente>;
