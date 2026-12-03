-- Ficha clínica: antecedentes por tipo, anamnesis más larga y registro de los
-- documentos emitidos (órdenes de exámenes y certificados).

-------------------------------------------------------------------------------
-- 1. Antecedentes por tipo. La columna «antecedentes» queda como «Otros».
--    fichas_clinicas ya tiene permisos de tabla completa para el médico,
--    así que las columnas nuevas quedan cubiertas por las mismas políticas.
-------------------------------------------------------------------------------
alter table public.fichas_clinicas
  add column morbidos text check (char_length(morbidos) <= 5000),
  add column quirurgicos text check (char_length(quirurgicos) <= 5000),
  add column gineco_obstetricos text check (char_length(gineco_obstetricos) <= 3000),
  add column familiares text check (char_length(familiares) <= 3000),
  add column laborales text check (char_length(laborales) <= 3000),
  add column tabaco text check (char_length(tabaco) <= 300),
  add column alcohol text check (char_length(alcohol) <= 300),
  add column drogas text check (char_length(drogas) <= 300);

-------------------------------------------------------------------------------
-- 2. Evolución: el motivo pasa a ser «Motivo de consulta y anamnesis» (texto largo).
-------------------------------------------------------------------------------
alter table public.notas_clinicas drop constraint notas_clinicas_motivo_check;
alter table public.notas_clinicas
  add constraint notas_clinicas_motivo_check check (char_length(motivo) <= 20000);

-------------------------------------------------------------------------------
-- 3. Documentos emitidos: órdenes de exámenes y certificados.
--    Se guardan al ver o compartir el PDF, para verlos en el historial.
--    «huella» (SHA-256 del contenido) evita guardar dos veces el mismo documento.
-------------------------------------------------------------------------------
create table public.documentos (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null default private.mi_consulta_id(),
  paciente_id uuid not null,
  tipo text not null check (tipo in ('orden_examenes', 'certificado')),
  fecha date not null,
  titulo text not null check (char_length(titulo) between 1 and 200),
  -- orden_examenes: { examenes: [..], diagnostico?, indicaciones?, firma? }
  -- certificado:    { texto, diagnostico?, firma? }
  datos jsonb not null check (jsonb_typeof(datos) = 'object' and pg_column_size(datos) <= 12000),
  huella text not null check (huella ~ '^[0-9a-f]{64}$'),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (paciente_id, huella),
  foreign key (paciente_id, consulta_id)
    references public.pacientes (id, consulta_id) on delete cascade
);

create index documentos_paciente_idx on public.documentos (paciente_id, consulta_id, fecha desc);
create index documentos_created_by_idx on public.documentos (created_by);

alter table public.documentos enable row level security;
revoke all on public.documentos from anon, authenticated;
grant select on public.documentos to authenticated;
-- Solo estas columnas: consulta, autor y fecha de creación los pone la base de datos.
grant insert (paciente_id, tipo, fecha, titulo, datos, huella) on public.documentos to authenticated;

create policy "Médico ve los documentos de su consulta"
  on public.documentos for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

create policy "Médico emite documentos"
  on public.documentos for insert to authenticated
  with check (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));
