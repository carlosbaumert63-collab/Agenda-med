-- Resultados de exámenes (valores numéricos) para seguir su evolución en el
-- tiempo. Solo el médico, como la ficha clínica.

create table public.resultados_examenes (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null default private.mi_consulta_id(),
  paciente_id uuid not null,
  fecha date not null,
  examen text not null check (char_length(examen) between 1 and 80),
  valor numeric(12, 3) not null,
  unidad text check (char_length(unidad) <= 20),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (paciente_id, consulta_id)
    references public.pacientes (id, consulta_id) on delete cascade
);

create index resultados_paciente_idx on public.resultados_examenes (paciente_id, consulta_id, examen, fecha);
create index resultados_created_by_idx on public.resultados_examenes (created_by);

create function private.resultados_antes_guardar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_by := auth.uid();
  new.created_at := now();
  return new;
end;
$$;

create trigger resultados_antes_guardar
  before insert on public.resultados_examenes
  for each row execute function private.resultados_antes_guardar();

alter table public.resultados_examenes enable row level security;
revoke all on public.resultados_examenes from anon, authenticated;
grant select, insert, delete on public.resultados_examenes to authenticated;

create policy "Médico gestiona los resultados de su consulta"
  on public.resultados_examenes for all to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()))
  with check (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));
