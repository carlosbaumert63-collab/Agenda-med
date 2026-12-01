-- Fase 1: consultas, miembros (médico / secretaria), invitaciones,
-- pacientes, ficha clínica y notas clínicas.
--
-- Reglas de acceso (RLS):
--   * Cada usuario pertenece a una sola consulta (tabla miembros).
--   * Médico y secretaria ven y editan los datos de contacto de los pacientes.
--   * Solo el médico ve la ficha clínica y las notas clínicas.
--   * Solo el médico invita secretarias, quita accesos y elimina pacientes.

create schema if not exists private;
grant usage on schema private to authenticated;

create type public.rol_miembro as enum ('medico', 'secretaria');

-------------------------------------------------------------------------------
-- Tablas
-------------------------------------------------------------------------------

create table public.consultas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.miembros (
  id uuid primary key references auth.users (id) on delete cascade,
  consulta_id uuid not null references public.consultas (id) on delete cascade,
  rol public.rol_miembro not null,
  nombre_completo text not null check (char_length(nombre_completo) between 1 and 120),
  email text not null,
  created_at timestamptz not null default now()
);
create index miembros_consulta_id_idx on public.miembros (consulta_id);

-- RUT chileno normalizado: sin puntos, con guion y DV en mayúscula (12345678-5).
create function private.rut_valido(rut text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  cuerpo text;
  suma int := 0;
  factor int := 2;
  resto int;
  esperado text;
begin
  if rut is null or rut !~ '^[1-9][0-9]{0,8}-[0-9K]$' then
    return false;
  end if;
  cuerpo := split_part(rut, '-', 1);
  for i in reverse length(cuerpo)..1 loop
    suma := suma + substr(cuerpo, i, 1)::int * factor;
    factor := case when factor = 7 then 2 else factor + 1 end;
  end loop;
  resto := 11 - (suma % 11);
  esperado := case resto when 11 then '0' when 10 then 'K' else resto::text end;
  return split_part(rut, '-', 2) = esperado;
end;
$$;

-- Funciones que usan las políticas RLS. Viven en el esquema "private",
-- que no está expuesto por la API.
create function private.mi_consulta_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select consulta_id from public.miembros where id = (select auth.uid());
$$;

create function private.es_medico()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.miembros
    where id = (select auth.uid()) and rol = 'medico'
  );
$$;

revoke all on function private.rut_valido(text) from public;
revoke all on function private.mi_consulta_id() from public;
revoke all on function private.es_medico() from public;
grant execute on function private.rut_valido(text) to authenticated;
grant execute on function private.mi_consulta_id() to authenticated;
grant execute on function private.es_medico() to authenticated;

create table public.invitaciones (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null default private.mi_consulta_id()
    references public.consultas (id) on delete cascade,
  email text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  rol public.rol_miembro not null default 'secretaria',
  creada_por uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  aceptada_at timestamptz,
  unique (consulta_id, email)
);
create index invitaciones_email_pendiente_idx on public.invitaciones (email) where aceptada_at is null;
create index invitaciones_creada_por_idx on public.invitaciones (creada_por);

create table public.pacientes (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null default private.mi_consulta_id()
    references public.consultas (id) on delete cascade,
  rut text not null check (private.rut_valido(rut)),
  nombres text not null check (char_length(nombres) between 1 and 100),
  apellidos text not null check (char_length(apellidos) between 1 and 100),
  fecha_nacimiento date check (fecha_nacimiento > '1900-01-01'),
  sexo text check (sexo in ('F', 'M', 'X')),
  email text check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefono text check (char_length(telefono) <= 30),
  direccion text check (char_length(direccion) <= 200),
  comuna text check (char_length(comuna) <= 80),
  prevision text check (char_length(prevision) <= 80),
  -- Consentimiento para recibir recordatorios de control por correo.
  acepta_recordatorios boolean not null default false,
  consentimiento_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (consulta_id, rut),
  unique (id, consulta_id),
  check (not acepta_recordatorios or email is not null)
);
create index pacientes_nombre_idx on public.pacientes (consulta_id, apellidos, nombres);
create index pacientes_created_by_idx on public.pacientes (created_by);

-- Datos clínicos: solo el médico.
create table public.fichas_clinicas (
  paciente_id uuid primary key,
  consulta_id uuid not null default private.mi_consulta_id(),
  diagnosticos text check (char_length(diagnosticos) <= 5000),
  antecedentes text check (char_length(antecedentes) <= 10000),
  alergias text check (char_length(alergias) <= 2000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  foreign key (paciente_id, consulta_id)
    references public.pacientes (id, consulta_id) on delete cascade
);
create index fichas_clinicas_consulta_idx on public.fichas_clinicas (paciente_id, consulta_id);
create index fichas_clinicas_updated_by_idx on public.fichas_clinicas (updated_by);

create table public.notas_clinicas (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null,
  consulta_id uuid not null default private.mi_consulta_id(),
  autor_id uuid references auth.users (id) on delete set null,
  fecha date not null default (now() at time zone 'America/Santiago')::date,
  contenido text not null check (char_length(contenido) between 1 and 20000),
  created_at timestamptz not null default now(),
  foreign key (paciente_id, consulta_id)
    references public.pacientes (id, consulta_id) on delete cascade
);
create index notas_clinicas_paciente_idx on public.notas_clinicas (paciente_id, consulta_id, fecha desc);
create index notas_clinicas_autor_idx on public.notas_clinicas (autor_id);

-------------------------------------------------------------------------------
-- Triggers
-------------------------------------------------------------------------------

create function private.pacientes_antes_guardar()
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

  if new.acepta_recordatorios then
    if tg_op = 'INSERT' or not old.acepta_recordatorios then
      new.consentimiento_at := now();
    else
      new.consentimiento_at := old.consentimiento_at;
    end if;
  else
    new.consentimiento_at := null;
  end if;
  return new;
end;
$$;

create trigger pacientes_antes_guardar
  before insert or update on public.pacientes
  for each row execute function private.pacientes_antes_guardar();

create function private.fichas_antes_guardar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

create trigger fichas_antes_guardar
  before insert or update on public.fichas_clinicas
  for each row execute function private.fichas_antes_guardar();

create function private.notas_antes_guardar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.autor_id := auth.uid();
    new.created_at := now();
  else
    new.autor_id := old.autor_id;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

create trigger notas_antes_guardar
  before insert or update on public.notas_clinicas
  for each row execute function private.notas_antes_guardar();

create function private.invitaciones_antes_guardar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.creada_por := auth.uid();
  new.created_at := now();
  new.aceptada_at := null;
  return new;
end;
$$;

create trigger invitaciones_antes_guardar
  before insert on public.invitaciones
  for each row execute function private.invitaciones_antes_guardar();

-- Al registrarse un usuario:
--   * si su correo tiene una invitación pendiente, entra a esa consulta con ese rol;
--   * si se registró como invitado y no hay invitación, se rechaza el registro;
--   * si no, se crea su propia consulta y queda como médico.
create function private.al_crear_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.invitaciones%rowtype;
  v_consulta uuid;
  v_email text := lower(new.email);
  v_nombre text := left(coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nombre_completo'), ''),
    split_part(v_email, '@', 1)
  ), 120);
begin
  select * into v_inv
  from public.invitaciones
  where email = v_email and aceptada_at is null
  order by created_at
  limit 1;

  if found then
    insert into public.miembros (id, consulta_id, rol, nombre_completo, email)
    values (new.id, v_inv.consulta_id, v_inv.rol, v_nombre, v_email);

    update public.invitaciones set aceptada_at = now() where id = v_inv.id;
  elsif new.raw_user_meta_data ->> 'modo' = 'invitacion' then
    raise exception 'SIN_INVITACION' using errcode = 'P0001';
  else
    insert into public.consultas (nombre)
    values (left(coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'nombre_consulta'), ''),
      'Consulta de ' || v_nombre
    ), 120))
    returning id into v_consulta;

    insert into public.miembros (id, consulta_id, rol, nombre_completo, email)
    values (new.id, v_consulta, 'medico', v_nombre, v_email);
  end if;

  return new;
end;
$$;

revoke all on function private.al_crear_usuario() from public;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function private.al_crear_usuario();

-------------------------------------------------------------------------------
-- Permisos y políticas RLS
-------------------------------------------------------------------------------

alter table public.consultas enable row level security;
alter table public.miembros enable row level security;
alter table public.invitaciones enable row level security;
alter table public.pacientes enable row level security;
alter table public.fichas_clinicas enable row level security;
alter table public.notas_clinicas enable row level security;

revoke all on public.consultas, public.miembros, public.invitaciones,
  public.pacientes, public.fichas_clinicas, public.notas_clinicas
  from anon, authenticated;

grant select on public.consultas to authenticated;
grant update (nombre) on public.consultas to authenticated;

grant select, delete on public.miembros to authenticated;
grant update (nombre_completo) on public.miembros to authenticated;

grant select, insert, delete on public.invitaciones to authenticated;

grant select, insert, update, delete on public.pacientes to authenticated;
grant select, insert, update on public.fichas_clinicas to authenticated;
grant select, insert, update, delete on public.notas_clinicas to authenticated;

-- consultas
create policy "Miembros ven su consulta"
  on public.consultas for select to authenticated
  using (id = (select private.mi_consulta_id()));

create policy "Médico edita su consulta"
  on public.consultas for update to authenticated
  using (id = (select private.mi_consulta_id()) and (select private.es_medico()))
  with check (id = (select private.mi_consulta_id()));

-- miembros
create policy "Miembros ven a su equipo"
  on public.miembros for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()));

create policy "Cada miembro edita su nombre"
  on public.miembros for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Médico quita accesos de su equipo"
  on public.miembros for delete to authenticated
  using (
    consulta_id = (select private.mi_consulta_id())
    and (select private.es_medico())
    and id <> (select auth.uid())
  );

-- invitaciones
create policy "Médico ve sus invitaciones"
  on public.invitaciones for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

create policy "Médico invita secretarias"
  on public.invitaciones for insert to authenticated
  with check (
    consulta_id = (select private.mi_consulta_id())
    and (select private.es_medico())
    and rol = 'secretaria'
  );

create policy "Médico anula invitaciones"
  on public.invitaciones for delete to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

-- pacientes
create policy "Equipo ve pacientes de su consulta"
  on public.pacientes for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()));

create policy "Equipo registra pacientes"
  on public.pacientes for insert to authenticated
  with check (consulta_id = (select private.mi_consulta_id()));

create policy "Equipo edita pacientes"
  on public.pacientes for update to authenticated
  using (consulta_id = (select private.mi_consulta_id()))
  with check (consulta_id = (select private.mi_consulta_id()));

create policy "Médico elimina pacientes"
  on public.pacientes for delete to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

-- fichas clínicas: solo médico
create policy "Médico ve fichas clínicas"
  on public.fichas_clinicas for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

create policy "Médico crea fichas clínicas"
  on public.fichas_clinicas for insert to authenticated
  with check (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

create policy "Médico edita fichas clínicas"
  on public.fichas_clinicas for update to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()))
  with check (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

-- notas clínicas: solo médico
create policy "Médico ve notas clínicas"
  on public.notas_clinicas for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

create policy "Médico escribe notas clínicas"
  on public.notas_clinicas for insert to authenticated
  with check (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

create policy "Médico edita sus notas clínicas"
  on public.notas_clinicas for update to authenticated
  using (
    consulta_id = (select private.mi_consulta_id())
    and (select private.es_medico())
    and autor_id = (select auth.uid())
  )
  with check (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));

create policy "Médico elimina notas clínicas"
  on public.notas_clinicas for delete to authenticated
  using (consulta_id = (select private.mi_consulta_id()) and (select private.es_medico()));
