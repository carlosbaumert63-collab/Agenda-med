-- Fase 2: agenda de citas y controles.
--
-- * citas: hora exacta en la agenda (fecha, hora, duración, estado).
-- * controles: "próximo control" de un paciente. Se indica con fecha aproximada
--   (ej. "en 3 meses") y, cuando se agenda la hora, se vincula a una cita.
--   Cada paciente tiene como máximo un control activo (pendiente o agendado).
--   fecha_objetivo siempre guarda la mejor fecha conocida: la aproximada, o la
--   de la cita cuando ya está agendada. Los recordatorios (fase 4) la usan.
--
-- Médico y secretaria gestionan la agenda; solo el médico elimina registros.

create type public.estado_cita as enum ('agendada', 'confirmada', 'atendida', 'no_asistio', 'cancelada');
create type public.estado_control as enum ('pendiente', 'agendado', 'realizado', 'cancelado');

-------------------------------------------------------------------------------
-- Tablas
-------------------------------------------------------------------------------

create table public.citas (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null default private.mi_consulta_id(),
  paciente_id uuid not null,
  inicio timestamptz not null,
  duracion_min int not null default 30 check (duracion_min between 5 and 480),
  motivo text check (char_length(motivo) <= 200),
  estado public.estado_cita not null default 'agendada',
  notas text check (char_length(notas) <= 2000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, consulta_id),
  foreign key (paciente_id, consulta_id)
    references public.pacientes (id, consulta_id) on delete cascade
);
create index citas_agenda_idx on public.citas (consulta_id, inicio);
create index citas_paciente_idx on public.citas (paciente_id, consulta_id, inicio desc);
create index citas_created_by_idx on public.citas (created_by);

create table public.controles (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null default private.mi_consulta_id(),
  paciente_id uuid not null,
  fecha_objetivo date not null,
  cita_id uuid,
  examenes text check (char_length(examenes) <= 2000),
  dias_aviso int not null default 7 check (dias_aviso between 1 and 60),
  estado public.estado_control not null default 'pendiente',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (paciente_id, consulta_id)
    references public.pacientes (id, consulta_id) on delete cascade,
  foreign key (cita_id, consulta_id)
    references public.citas (id, consulta_id) on delete set null (cita_id)
);
create index controles_lista_idx on public.controles (consulta_id, estado, fecha_objetivo);
create index controles_paciente_idx on public.controles (paciente_id, consulta_id);
create unique index controles_cita_unica_idx on public.controles (cita_id) where cita_id is not null;
create index controles_cita_idx on public.controles (cita_id, consulta_id);
create index controles_created_by_idx on public.controles (created_by);
-- Un solo "próximo control" activo por paciente.
create unique index controles_activo_unico_idx on public.controles (paciente_id)
  where estado in ('pendiente', 'agendado');

-------------------------------------------------------------------------------
-- Triggers
-------------------------------------------------------------------------------

create function private.citas_antes_guardar()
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
  new.updated_at := now();
  return new;
end;
$$;

create trigger citas_antes_guardar
  before insert or update on public.citas
  for each row execute function private.citas_antes_guardar();

create function private.controles_antes_guardar()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_inicio timestamptz;
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
    new.created_at := now();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();

  if new.cita_id is not null then
    select inicio into v_inicio
    from public.citas
    where id = new.cita_id and paciente_id = new.paciente_id;
    if not found then
      raise exception 'La cita no corresponde a este paciente' using errcode = 'P0001';
    end if;
    new.fecha_objetivo := (v_inicio at time zone 'America/Santiago')::date;
    if new.estado = 'pendiente' then
      new.estado := 'agendado';
    end if;
  elsif new.estado = 'agendado' then
    new.estado := 'pendiente';
  end if;

  return new;
end;
$$;

create trigger controles_antes_guardar
  before insert or update on public.controles
  for each row execute function private.controles_antes_guardar();

-- Mantiene el control vinculado al día con su cita.
create function private.citas_despues_actualizar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Cambio de fecha: el control toma la nueva fecha.
  if new.inicio is distinct from old.inicio then
    update public.controles
    set fecha_objetivo = (new.inicio at time zone 'America/Santiago')::date
    where cita_id = new.id;
  end if;

  if new.estado is distinct from old.estado then
    if new.estado = 'atendida' then
      update public.controles set estado = 'realizado'
      where cita_id = new.id and estado = 'agendado';
    elsif new.estado in ('cancelada', 'no_asistio') then
      -- El control queda pendiente para volver a agendarlo.
      update public.controles set cita_id = null, estado = 'pendiente'
      where cita_id = new.id and estado in ('agendado', 'realizado')
        and not exists (
          select 1 from public.controles otro
          where otro.paciente_id = new.paciente_id
            and otro.estado in ('pendiente', 'agendado')
            and otro.cita_id is distinct from new.id
        );
    elsif old.estado = 'atendida' then
      -- Se deshizo "atendida".
      update public.controles set estado = 'agendado'
      where cita_id = new.id and estado = 'realizado'
        and not exists (
          select 1 from public.controles otro
          where otro.paciente_id = new.paciente_id
            and otro.estado in ('pendiente', 'agendado')
        );
    end if;
  end if;

  return null;
end;
$$;

create trigger citas_despues_actualizar
  after update on public.citas
  for each row execute function private.citas_despues_actualizar();

-------------------------------------------------------------------------------
-- Permisos y RLS
-------------------------------------------------------------------------------

alter table public.citas enable row level security;
alter table public.controles enable row level security;

revoke all on public.citas, public.controles from anon, authenticated;
grant select, insert, update, delete on public.citas to authenticated;
grant select, insert, update, delete on public.controles to authenticated;

create policy "Equipo ve citas de su consulta"
  on public.citas for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()));

create policy "Equipo agenda citas"
  on public.citas for insert to authenticated
  with check (consulta_id = (select private.mi_consulta_id()));

create policy "Equipo edita citas"
  on public.citas for update to authenticated
  using (consulta_id = (select private.mi_consulta_id()))
  with check (consulta_id = (select private.mi_consulta_id()));

create policy "Médico elimina citas"
  on public.citas for delete to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

create policy "Equipo ve controles de su consulta"
  on public.controles for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()));

create policy "Equipo indica controles"
  on public.controles for insert to authenticated
  with check (consulta_id = (select private.mi_consulta_id()));

create policy "Equipo edita controles"
  on public.controles for update to authenticated
  using (consulta_id = (select private.mi_consulta_id()))
  with check (consulta_id = (select private.mi_consulta_id()));

create policy "Médico elimina controles"
  on public.controles for delete to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));
