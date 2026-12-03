import "server-only";
import ExcelJS from "exceljs";
import { fechaEnChile, horaEnChile } from "@/lib/fechas";
import { leerItems } from "@/lib/medicamentos";
import { NOMBRE_DOCUMENTO, leerDocumento } from "@/lib/documentos";
import { leerEtiquetas, nombreColor } from "@/lib/colores";
import { formatearRut } from "@/lib/rut";
import type { createClient } from "@/lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof createClient>>;

/** Lee todas las filas de una consulta, de a 1000 (límite de la API). */
async function todas<T>(pedir: (desde: number, hasta: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const filas: T[] = [];
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await pedir(desde, desde + 999);
    if (error) throw new Error("No se pudo leer la base de datos");
    filas.push(...(data ?? []));
    if (!data || data.length < 1000) return filas;
  }
}

const SI_NO = (v: boolean) => (v ? "Sí" : "No");

function hoja(libro: ExcelJS.Workbook, nombre: string, columnas: { titulo: string; ancho: number }[], filas: unknown[][]) {
  const h = libro.addWorksheet(nombre, { views: [{ state: "frozen", ySplit: 1 }] });
  h.columns = columnas.map((c) => ({ header: c.titulo, width: c.ancho }));
  h.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  h.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17737A" } };
  for (const fila of filas) h.addRow(fila);
  h.eachRow((row, n) => {
    if (n > 1) row.alignment = { vertical: "top", wrapText: true };
  });
}

/** Arma el Excel con todos los datos de la consulta (solo lo llama el médico). */
export async function generarRespaldo(supabase: Cliente, nombreConsulta: string): Promise<ArrayBuffer> {
  const { data: consulta } = await supabase.from("consultas").select("etiquetas_color").maybeSingle();
  const etiquetas = leerEtiquetas(consulta?.etiquetas_color);
  const [pacientes, citas, controles, recetas, fichas, notas, resultados, documentos] = await Promise.all([
    todas((a, b) =>
      supabase
        .from("pacientes")
        .select("id, rut, nombres, apellidos, fecha_nacimiento, sexo, email, telefono, direccion, comuna, prevision, acepta_recordatorios, created_at")
        .order("apellidos")
        .range(a, b),
    ),
    todas((a, b) =>
      supabase
        .from("citas")
        .select("inicio, duracion_min, motivo, estado, notas, color, paciente:pacientes(nombres, apellidos, rut)")
        .order("inicio")
        .range(a, b),
    ),
    todas((a, b) =>
      supabase
        .from("controles")
        .select("fecha_objetivo, estado, examenes, dias_aviso, cita:citas(inicio), paciente:pacientes(nombres, apellidos, rut)")
        .order("fecha_objetivo")
        .range(a, b),
    ),
    todas((a, b) =>
      supabase
        .from("recetas")
        .select("fecha, medicamentos, diagnostico, indicaciones, cronica, vence_el, anulada_at, paciente:pacientes(nombres, apellidos, rut)")
        .order("fecha")
        .range(a, b),
    ),
    todas((a, b) =>
      supabase
        .from("fichas_clinicas")
        .select(
          "diagnosticos, alergias, morbidos, quirurgicos, gineco_obstetricos, familiares, laborales, tabaco, alcohol, drogas, antecedentes, updated_at, paciente:pacientes(nombres, apellidos, rut)",
        )
        .range(a, b),
    ),
    todas((a, b) =>
      supabase
        .from("notas_clinicas")
        .select("fecha, contenido, motivo, examen_fisico, diagnostico, indicaciones, paciente:pacientes(nombres, apellidos, rut)")
        .order("fecha")
        .range(a, b),
    ),
    todas((a, b) =>
      supabase
        .from("resultados_examenes")
        .select("fecha, examen, valor, unidad, paciente:pacientes(nombres, apellidos, rut)")
        .order("fecha")
        .range(a, b),
    ),
    todas((a, b) =>
      supabase
        .from("documentos")
        .select("fecha, tipo, datos, paciente:pacientes(nombres, apellidos, rut)")
        .order("fecha")
        .range(a, b),
    ),
  ]);

  type P = { nombres: string; apellidos: string; rut: string } | null;
  const nombre = (p: P) => (p ? `${p.nombres} ${p.apellidos}` : "");
  const rut = (p: P) => (p ? formatearRut(p.rut) : "");

  const libro = new ExcelJS.Workbook();
  libro.creator = "Agenda Med";
  libro.title = `Respaldo ${nombreConsulta}`;

  hoja(
    libro,
    "Pacientes",
    [
      { titulo: "RUT", ancho: 14 },
      { titulo: "Nombres", ancho: 20 },
      { titulo: "Apellidos", ancho: 22 },
      { titulo: "Fecha de nacimiento", ancho: 14 },
      { titulo: "Sexo", ancho: 6 },
      { titulo: "Correo", ancho: 28 },
      { titulo: "Teléfono", ancho: 16 },
      { titulo: "Dirección", ancho: 30 },
      { titulo: "Comuna", ancho: 16 },
      { titulo: "Previsión", ancho: 12 },
      { titulo: "Acepta recordatorios", ancho: 12 },
      { titulo: "Registrado", ancho: 12 },
    ],
    pacientes.map((p) => [
      formatearRut(p.rut),
      p.nombres,
      p.apellidos,
      p.fecha_nacimiento ?? "",
      p.sexo ?? "",
      p.email ?? "",
      p.telefono ?? "",
      p.direccion ?? "",
      p.comuna ?? "",
      p.prevision ?? "",
      SI_NO(p.acepta_recordatorios),
      fechaEnChile(p.created_at),
    ]),
  );

  hoja(
    libro,
    "Citas",
    [
      { titulo: "Fecha", ancho: 12 },
      { titulo: "Hora", ancho: 7 },
      { titulo: "Duración (min)", ancho: 9 },
      { titulo: "Paciente", ancho: 28 },
      { titulo: "RUT", ancho: 14 },
      { titulo: "Motivo", ancho: 24 },
      { titulo: "Estado", ancho: 12 },
      { titulo: "Notas", ancho: 40 },
      { titulo: "Color", ancho: 18 },
    ],
    citas.map((c) => [
      fechaEnChile(c.inicio),
      horaEnChile(c.inicio),
      c.duracion_min,
      nombre(c.paciente),
      rut(c.paciente),
      c.motivo ?? "",
      c.estado,
      c.notas ?? "",
      nombreColor(c.color, etiquetas) ?? "",
    ]),
  );

  hoja(
    libro,
    "Controles",
    [
      { titulo: "Paciente", ancho: 28 },
      { titulo: "RUT", ancho: 14 },
      { titulo: "Fecha aproximada", ancho: 12 },
      { titulo: "Estado", ancho: 12 },
      { titulo: "Hora agendada", ancho: 18 },
      { titulo: "Exámenes", ancho: 50 },
      { titulo: "Aviso (días antes)", ancho: 10 },
    ],
    controles.map((k) => [
      nombre(k.paciente),
      rut(k.paciente),
      k.fecha_objetivo,
      k.estado,
      k.cita ? `${fechaEnChile(k.cita.inicio)} ${horaEnChile(k.cita.inicio)}` : "",
      k.examenes ?? "",
      k.dias_aviso,
    ]),
  );

  hoja(
    libro,
    "Recetas",
    [
      { titulo: "Fecha", ancho: 12 },
      { titulo: "Paciente", ancho: 28 },
      { titulo: "RUT", ancho: 14 },
      { titulo: "Medicamentos", ancho: 60 },
      { titulo: "Diagnóstico", ancho: 24 },
      { titulo: "Indicaciones", ancho: 30 },
      { titulo: "Crónica", ancho: 8 },
      { titulo: "Vence", ancho: 12 },
      { titulo: "Anulada", ancho: 8 },
    ],
    recetas.map((r) => [
      r.fecha,
      nombre(r.paciente),
      rut(r.paciente),
      leerItems(r.medicamentos)
        .map((i) => `${i.medicamento}: ${i.indicacion}${i.cantidad ? ` (${i.cantidad})` : ""}`)
        .join("\n"),
      r.diagnostico ?? "",
      r.indicaciones ?? "",
      SI_NO(r.cronica),
      r.vence_el ?? "",
      SI_NO(Boolean(r.anulada_at)),
    ]),
  );

  hoja(
    libro,
    "Fichas clínicas",
    [
      { titulo: "Paciente", ancho: 28 },
      { titulo: "RUT", ancho: 14 },
      { titulo: "Diagnósticos", ancho: 40 },
      { titulo: "Alergias", ancho: 24 },
      { titulo: "Mórbidos", ancho: 40 },
      { titulo: "Quirúrgicos", ancho: 30 },
      { titulo: "Gineco-obstétricos", ancho: 30 },
      { titulo: "Familiares", ancho: 30 },
      { titulo: "Laborales", ancho: 30 },
      { titulo: "Tabaco", ancho: 16 },
      { titulo: "Alcohol", ancho: 16 },
      { titulo: "Drogas", ancho: 16 },
      { titulo: "Otros antecedentes", ancho: 40 },
      { titulo: "Actualizada", ancho: 12 },
    ],
    fichas.map((f) => [
      nombre(f.paciente),
      rut(f.paciente),
      f.diagnosticos ?? "",
      f.alergias ?? "",
      f.morbidos ?? "",
      f.quirurgicos ?? "",
      f.gineco_obstetricos ?? "",
      f.familiares ?? "",
      f.laborales ?? "",
      f.tabaco ?? "",
      f.alcohol ?? "",
      f.drogas ?? "",
      f.antecedentes ?? "",
      fechaEnChile(f.updated_at),
    ]),
  );

  hoja(
    libro,
    "Evoluciones",
    [
      { titulo: "Fecha", ancho: 12 },
      { titulo: "Paciente", ancho: 28 },
      { titulo: "RUT", ancho: 14 },
      { titulo: "Motivo y anamnesis", ancho: 50 },
      { titulo: "Examen físico", ancho: 50 },
      { titulo: "Diagnóstico", ancho: 30 },
      { titulo: "Indicaciones", ancho: 50 },
      { titulo: "Nota (texto libre)", ancho: 50 },
    ],
    notas.map((n) => [
      n.fecha,
      nombre(n.paciente),
      rut(n.paciente),
      n.motivo ?? "",
      n.examen_fisico ?? "",
      n.diagnostico ?? "",
      n.indicaciones ?? "",
      n.contenido ?? "",
    ]),
  );

  hoja(
    libro,
    "Resultados de exámenes",
    [
      { titulo: "Fecha", ancho: 12 },
      { titulo: "Paciente", ancho: 28 },
      { titulo: "RUT", ancho: 14 },
      { titulo: "Examen", ancho: 24 },
      { titulo: "Valor", ancho: 10 },
      { titulo: "Unidad", ancho: 10 },
    ],
    resultados.map((x) => [x.fecha, nombre(x.paciente), rut(x.paciente), x.examen, Number(x.valor), x.unidad ?? ""]),
  );

  hoja(
    libro,
    "Órdenes y certificados",
    [
      { titulo: "Fecha", ancho: 12 },
      { titulo: "Paciente", ancho: 28 },
      { titulo: "RUT", ancho: 14 },
      { titulo: "Tipo", ancho: 18 },
      { titulo: "Contenido", ancho: 70 },
      { titulo: "Diagnóstico", ancho: 30 },
    ],
    documentos.flatMap((x) => {
      const d = leerDocumento(x);
      if (!d) return [];
      const contenido = d.tipo === "orden_examenes" ? d.datos.examenes.join("\n") : d.datos.texto;
      return [[x.fecha, nombre(x.paciente), rut(x.paciente), NOMBRE_DOCUMENTO[d.tipo], contenido, d.datos.diagnostico ?? ""]];
    }),
  );

  return libro.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}
