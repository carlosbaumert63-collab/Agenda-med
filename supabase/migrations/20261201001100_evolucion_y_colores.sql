-- Evolución del paciente (atención estructurada), plantilla del examen físico
-- y colores de la agenda.

-------------------------------------------------------------------------------
-- 1. Evolución: las notas de consulta pasan a tener campos propios.
--    Las notas antiguas conservan su texto en «contenido».
-------------------------------------------------------------------------------
alter table public.notas_clinicas
  alter column contenido drop not null,
  add column motivo text check (char_length(motivo) <= 2000),
  add column examen_fisico text check (char_length(examen_fisico) <= 20000),
  add column diagnostico text check (char_length(diagnostico) <= 2000),
  add column indicaciones text check (char_length(indicaciones) <= 20000);

alter table public.notas_clinicas
  add constraint notas_clinicas_con_contenido check (
    coalesce(
      nullif(btrim(contenido), ''),
      nullif(btrim(motivo), ''),
      nullif(btrim(examen_fisico), ''),
      nullif(btrim(diagnostico), ''),
      nullif(btrim(indicaciones), '')
    ) is not null
  );

-------------------------------------------------------------------------------
-- 2. Consulta: plantilla del examen físico y nombres de los colores.
--    plantilla_examen_fisico: null = usar la sugerida por la app; '' = sin plantilla.
--    etiquetas_color: {"verde": "Primera consulta", "azul": "Control", ...}
-------------------------------------------------------------------------------
alter table public.consultas
  add column plantilla_examen_fisico text check (char_length(plantilla_examen_fisico) <= 5000),
  add column etiquetas_color jsonb not null default '{}'::jsonb
    check (jsonb_typeof(etiquetas_color) = 'object' and pg_column_size(etiquetas_color) <= 4000);

grant update (plantilla_examen_fisico, etiquetas_color) on public.consultas to authenticated;

-------------------------------------------------------------------------------
-- 3. Color de cada cita (lo elige el médico o la secretaria al agendar).
-------------------------------------------------------------------------------
alter table public.citas
  add column color text check (
    color in ('azul', 'naranjo', 'turquesa', 'amarillo', 'rosado', 'verde', 'violeta', 'rojo')
  );
