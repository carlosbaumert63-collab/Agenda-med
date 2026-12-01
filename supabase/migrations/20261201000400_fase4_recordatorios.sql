-- Fase 4: recordatorios automáticos por correo + conteo de citas por día.
--
-- La tarea diaria (Vercel Cron -> /api/recordatorios) no usa ninguna llave de
-- administrador: llama a dos funciones que exigen un token secreto. En la base
-- solo se guarda el hash SHA-256 del token (tabla private.configuracion, que se
-- llena fuera de las migraciones).

-------------------------------------------------------------------------------
-- Datos de contacto de la consulta (aparecen en los correos)
-------------------------------------------------------------------------------

alter table public.consultas
  add column telefono text check (char_length(telefono) <= 30),
  add column direccion text check (char_length(direccion) <= 200),
  add column email_contacto text
    check (email_contacto is null or email_contacto ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  add column recordatorios_activos boolean not null default true;

revoke update on public.consultas from authenticated;
grant update (nombre, telefono, direccion, email_contacto, recordatorios_activos)
  on public.consultas to authenticated;

-------------------------------------------------------------------------------
-- Historial de recordatorios
-------------------------------------------------------------------------------

create type public.estado_recordatorio as enum ('enviado', 'error');

create table public.recordatorios (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null references public.consultas (id) on delete cascade,
  control_id uuid references public.controles (id) on delete set null,
  paciente_id uuid not null,
  email text not null,
  fecha_control date not null,
  estado public.estado_recordatorio not null,
  detalle text,
  proveedor_id text,
  created_at timestamptz not null default now(),
  foreign key (paciente_id, consulta_id)
    references public.pacientes (id, consulta_id) on delete cascade
);
create index recordatorios_consulta_idx on public.recordatorios (consulta_id, created_at desc);
create index recordatorios_paciente_idx on public.recordatorios (paciente_id, consulta_id);
create unique index recordatorios_enviado_unico_idx on public.recordatorios (control_id, fecha_control)
  where estado = 'enviado';

alter table public.recordatorios enable row level security;
revoke all on public.recordatorios from anon, authenticated;
grant select on public.recordatorios to authenticated;

create policy "Equipo ve recordatorios de su consulta"
  on public.recordatorios for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()));

-------------------------------------------------------------------------------
-- Token de la tarea diaria
-------------------------------------------------------------------------------

create table private.configuracion (
  clave text primary key,
  valor text not null
);
revoke all on private.configuracion from public, anon, authenticated;

create function private.token_tarea_valido(p_token text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_token is not null and exists (
    select 1 from private.configuracion
    where clave = 'tarea_recordatorios_sha256'
      and valor = encode(extensions.digest(p_token, 'sha256'), 'hex')
  );
$$;
revoke all on function private.token_tarea_valido(text) from public;

-- Controles a los que hoy (hora de Chile) les toca recordatorio:
-- fecha del control entre hoy y hoy + días de aviso, paciente con correo y
-- consentimiento, consulta con recordatorios activos y sin envío previo para
-- esa fecha. Si un día la tarea no corre, al siguiente se pone al día.
create function public.recordatorios_pendientes(p_token text)
returns table (
  control_id uuid,
  fecha_control date,
  cita_inicio timestamptz,
  examenes text,
  paciente_nombres text,
  paciente_email text,
  consulta_nombre text,
  consulta_telefono text,
  consulta_direccion text,
  consulta_email text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_hoy date := (now() at time zone 'America/Santiago')::date;
begin
  if not private.token_tarea_valido(p_token) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  return query
  select
    k.id,
    k.fecha_objetivo,
    ci.inicio,
    k.examenes,
    p.nombres,
    p.email,
    c.nombre,
    c.telefono,
    c.direccion,
    coalesce(c.email_contacto, med.email)
  from public.controles k
  join public.pacientes p on p.id = k.paciente_id
  join public.consultas c on c.id = k.consulta_id
  left join public.citas ci on ci.id = k.cita_id
  left join lateral (
    select m.email from public.miembros m
    where m.consulta_id = c.id and m.rol = 'medico'
    order by m.created_at
    limit 1
  ) med on true
  where k.estado in ('pendiente', 'agendado')
    and c.recordatorios_activos
    and p.acepta_recordatorios
    and p.email is not null
    and k.fecha_objetivo >= v_hoy
    and k.fecha_objetivo - k.dias_aviso <= v_hoy
    and not exists (
      select 1 from public.recordatorios r
      where r.control_id = k.id and r.fecha_control = k.fecha_objetivo and r.estado = 'enviado'
    )
  order by k.fecha_objetivo
  limit 300;
end;
$$;

create function public.registrar_recordatorio(
  p_token text,
  p_control_id uuid,
  p_fecha_control date,
  p_enviado boolean,
  p_detalle text,
  p_proveedor_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.token_tarea_valido(p_token) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  insert into public.recordatorios
    (consulta_id, control_id, paciente_id, email, fecha_control, estado, detalle, proveedor_id)
  select k.consulta_id, k.id, k.paciente_id, p.email, p_fecha_control,
         case when p_enviado then 'enviado'::public.estado_recordatorio else 'error'::public.estado_recordatorio end,
         left(p_detalle, 500), left(p_proveedor_id, 100)
  from public.controles k
  join public.pacientes p on p.id = k.paciente_id
  where k.id = p_control_id and p.email is not null
  on conflict (control_id, fecha_control) where estado = 'enviado' do nothing;
end;
$$;

revoke all on function public.recordatorios_pendientes(text) from public;
revoke all on function public.registrar_recordatorio(text, uuid, date, boolean, text, text) from public;
grant execute on function public.recordatorios_pendientes(text) to anon;
grant execute on function public.registrar_recordatorio(text, uuid, date, boolean, text, text) to anon;

-------------------------------------------------------------------------------
-- Conteo de citas activas por día (vistas semana / mes / año de la agenda).
-- security invoker: respeta las políticas RLS de quien consulta.
-------------------------------------------------------------------------------

create function public.citas_por_dia(p_desde date, p_hasta date)
returns table (dia date, cantidad int)
language sql
stable
security invoker
set search_path = ''
as $$
  select (c.inicio at time zone 'America/Santiago')::date, count(*)::int
  from public.citas c
  where c.inicio >= (p_desde::timestamp at time zone 'America/Santiago')
    and c.inicio < (p_hasta::timestamp at time zone 'America/Santiago')
    and c.estado in ('agendada', 'confirmada', 'atendida')
  group by 1
  order by 1;
$$;

revoke all on function public.citas_por_dia(date, date) from public;
grant execute on function public.citas_por_dia(date, date) to authenticated;
