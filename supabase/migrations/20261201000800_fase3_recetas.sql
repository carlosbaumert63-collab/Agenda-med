-- Fase 3: recetas (receta simple chilena en PDF), plantillas de exámenes por
-- medicamento y control de recetas crónicas. Todo es solo del médico.

-------------------------------------------------------------------------------
-- Datos del médico para la receta
-------------------------------------------------------------------------------

alter table public.consultas
  add column medico_rut text check (medico_rut is null or private.rut_valido(medico_rut)),
  add column medico_registro text check (char_length(medico_registro) between 1 and 30),
  add column tamano_receta text not null default 'media_carta'
    check (tamano_receta in ('carta', 'media_carta')),
  add column firma_actualizada_at timestamptz;

grant update (medico_rut, medico_registro, tamano_receta, firma_actualizada_at)
  on public.consultas to authenticated;

-- Imagen de firma y timbre: bucket privado, una carpeta por consulta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('firmas', 'firmas', false, 1048576, array['image/png', 'image/jpeg'])
on conflict (id) do nothing;

create policy "Médico gestiona la firma de su consulta"
  on storage.objects for all to authenticated
  using (
    bucket_id = 'firmas'
    and (storage.foldername(name))[1] = (select private.mi_consulta_id())::text
    and (select private.es_medico())
  )
  with check (
    bucket_id = 'firmas'
    and (storage.foldername(name))[1] = (select private.mi_consulta_id())::text
    and (select private.es_medico())
  );

-------------------------------------------------------------------------------
-- Plantillas de exámenes por medicamento (editables por el médico)
-------------------------------------------------------------------------------

create table public.plantillas_examenes (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null default private.mi_consulta_id()
    references public.consultas (id) on delete cascade,
  medicamento text not null check (char_length(medicamento) between 1 and 80),
  examenes text not null check (char_length(examenes) between 1 and 500),
  cada_meses int not null default 3 check (cada_meses between 1 and 24),
  created_at timestamptz not null default now(),
  unique (consulta_id, medicamento)
);

alter table public.plantillas_examenes enable row level security;
revoke all on public.plantillas_examenes from anon, authenticated;
grant select, insert, delete on public.plantillas_examenes to authenticated;
grant update (medicamento, examenes, cada_meses) on public.plantillas_examenes to authenticated;

create policy "Médico gestiona sus plantillas"
  on public.plantillas_examenes for all to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()))
  with check (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

-- Sugerencias iniciales (el médico las revisa y ajusta).
create function private.sembrar_plantillas(p_consulta uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.plantillas_examenes (consulta_id, medicamento, examenes, cada_meses)
  values
    (p_consulta, 'Metotrexato', 'Hemograma, perfil hepático, creatinina', 3),
    (p_consulta, 'Leflunomida', 'Hemograma, perfil hepático, creatinina, presión arterial', 3),
    (p_consulta, 'Sulfasalazina', 'Hemograma, perfil hepático, creatinina', 3),
    (p_consulta, 'Azatioprina', 'Hemograma, perfil hepático', 3),
    (p_consulta, 'Micofenolato', 'Hemograma, perfil hepático, creatinina', 3),
    (p_consulta, 'Tofacitinib', 'Hemograma, perfil hepático, perfil lipídico, creatinina', 3),
    (p_consulta, 'Hidroxicloroquina', 'Control oftalmológico (fondo de ojo, OCT y campo visual)', 12),
    (p_consulta, 'Prednisona', 'Glicemia, presión arterial', 6),
    (p_consulta, 'Alopurinol', 'Ácido úrico, creatinina, perfil hepático', 6),
    (p_consulta, 'Febuxostat', 'Ácido úrico, perfil hepático', 6),
    (p_consulta, 'Colchicina', 'Hemograma, creatinina', 6),
    (p_consulta, 'Adalimumab', 'Hemograma, perfil hepático', 6),
    (p_consulta, 'Etanercept', 'Hemograma, perfil hepático', 6)
  on conflict (consulta_id, medicamento) do nothing;
$$;
revoke all on function private.sembrar_plantillas(uuid) from public;

create function private.consultas_sembrar_plantillas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.sembrar_plantillas(new.id);
  return new;
end;
$$;

create trigger consultas_sembrar_plantillas
  after insert on public.consultas
  for each row execute function private.consultas_sembrar_plantillas();

select private.sembrar_plantillas(id) from public.consultas;

-------------------------------------------------------------------------------
-- Recetas
-------------------------------------------------------------------------------

create table public.recetas (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null default private.mi_consulta_id(),
  paciente_id uuid not null,
  fecha date not null default (now() at time zone 'America/Santiago')::date,
  diagnostico text check (char_length(diagnostico) <= 300),
  -- [{ "medicamento": "...", "indicacion": "...", "cantidad": "..." }, ...]
  medicamentos jsonb not null check (
    jsonb_typeof(medicamentos) = 'array' and jsonb_array_length(medicamentos) between 1 and 12
  ),
  indicaciones text check (char_length(indicaciones) <= 1500),
  cronica boolean not null default false,
  vigencia_meses int check (vigencia_meses between 1 and 12),
  vence_el date generated always as (
    case when cronica then (fecha + make_interval(months => vigencia_meses))::date end
  ) stored,
  con_firma boolean not null default false,
  anulada_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (not cronica or vigencia_meses is not null),
  unique (id, consulta_id),
  foreign key (paciente_id, consulta_id)
    references public.pacientes (id, consulta_id) on delete cascade
);

create index recetas_paciente_idx on public.recetas (paciente_id, consulta_id, fecha desc);
create index recetas_vencimiento_idx on public.recetas (consulta_id, vence_el)
  where cronica and anulada_at is null;
create index recetas_created_by_idx on public.recetas (created_by);

create function private.recetas_antes_guardar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
    new.created_at := now();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

create trigger recetas_antes_guardar
  before insert or update on public.recetas
  for each row execute function private.recetas_antes_guardar();

alter table public.recetas enable row level security;
revoke all on public.recetas from anon, authenticated;
grant select, insert on public.recetas to authenticated;
-- Las recetas no se editan ni se borran: solo se anulan.
grant update (anulada_at) on public.recetas to authenticated;

create policy "Médico ve las recetas de su consulta"
  on public.recetas for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

create policy "Médico emite recetas"
  on public.recetas for insert to authenticated
  with check (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

create policy "Médico anula recetas"
  on public.recetas for update to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()))
  with check (consulta_id = (select private.mi_consulta_id()));

-- Recetas crónicas por vencer: la última receta crónica vigente de cada
-- paciente cuyo vencimiento cae dentro de los próximos p_dias (o ya venció).
create function public.recetas_por_vencer(p_dias int default 30)
returns table (
  receta_id uuid,
  paciente_id uuid,
  paciente_nombre text,
  fecha date,
  vence_el date,
  medicamentos jsonb
)
language sql
stable
security invoker
set search_path = ''
as $$
  select x.id, x.paciente_id, x.nombre, x.fecha, x.vence_el, x.medicamentos
  from (
    select distinct on (r.paciente_id)
      r.id, r.paciente_id, p.nombres || ' ' || p.apellidos as nombre, r.fecha, r.vence_el, r.medicamentos
    from public.recetas r
    join public.pacientes p on p.id = r.paciente_id
    where r.cronica and r.anulada_at is null
    order by r.paciente_id, r.fecha desc, r.created_at desc
  ) x
  where x.vence_el <= (now() at time zone 'America/Santiago')::date + p_dias
  order by x.vence_el;
$$;

revoke all on function public.recetas_por_vencer(int) from public, anon;
grant execute on function public.recetas_por_vencer(int) to authenticated;
