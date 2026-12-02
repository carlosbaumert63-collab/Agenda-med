-- Recordatorio de cada cita (el día antes) con enlace para confirmar asistencia.
--
-- La misma tarea diaria de los controles (/api/recordatorios, con el token
-- secreto) busca las citas de mañana, envía el correo y registra el envío con
-- el hash SHA-256 del enlace de confirmación (el enlace no se guarda).
-- El paciente abre el enlace sin iniciar sesión; la página le muestra la hora
-- y un botón para confirmar (abrir el enlace no confirma nada por sí solo).

create table public.avisos_cita (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null references public.consultas (id) on delete cascade,
  cita_id uuid not null references public.citas (id) on delete cascade,
  -- Hora de la cita al enviar el aviso: si se cambia la hora, el enlace deja de servir.
  inicio timestamptz not null,
  email text not null,
  estado public.estado_recordatorio not null,
  detalle text,
  proveedor_id text,
  token_hash text unique,
  confirmada_at timestamptz,
  created_at timestamptz not null default now()
);

create index avisos_cita_cita_idx on public.avisos_cita (cita_id, created_at desc);
create index avisos_cita_consulta_idx on public.avisos_cita (consulta_id, created_at desc);
create unique index avisos_cita_enviado_unico_idx on public.avisos_cita (cita_id, inicio)
  where estado = 'enviado';

alter table public.avisos_cita enable row level security;
revoke all on public.avisos_cita from anon, authenticated;
grant select on public.avisos_cita to authenticated;

create policy "Equipo ve avisos de citas de su consulta"
  on public.avisos_cita for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()));

-------------------------------------------------------------------------------
-- Tarea diaria: citas de mañana cuyo paciente autorizó recordatorios.
-------------------------------------------------------------------------------
create function public.avisos_cita_pendientes(p_token text)
returns table (
  cita_id uuid,
  inicio timestamptz,
  estado public.estado_cita,
  motivo text,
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
  v_manana date := (now() at time zone 'America/Santiago')::date + 1;
begin
  if not private.token_tarea_valido(p_token) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  return query
  select
    ci.id, ci.inicio, ci.estado, ci.motivo,
    p.nombres, p.email,
    c.nombre, c.telefono, c.direccion,
    coalesce(c.email_contacto, med.email)
  from public.citas ci
  join public.pacientes p on p.id = ci.paciente_id
  join public.consultas c on c.id = ci.consulta_id
  left join lateral (
    select m.email from public.miembros m
    where m.consulta_id = c.id and m.rol = 'medico'
    order by m.created_at
    limit 1
  ) med on true
  where ci.estado in ('agendada', 'confirmada')
    and (ci.inicio at time zone 'America/Santiago')::date = v_manana
    and c.recordatorios_activos
    and p.acepta_recordatorios
    and p.email is not null
    and not exists (
      select 1 from public.avisos_cita a
      where a.cita_id = ci.id and a.inicio = ci.inicio and a.estado = 'enviado'
    )
  order by ci.inicio
  limit 300;
end;
$$;

create function public.registrar_aviso_cita(
  p_token text,
  p_cita_id uuid,
  p_inicio timestamptz,
  p_enviado boolean,
  p_detalle text,
  p_proveedor_id text,
  p_token_hash text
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
  if p_token_hash is not null and p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Hash no válido' using errcode = '22023';
  end if;

  insert into public.avisos_cita
    (consulta_id, cita_id, inicio, email, estado, detalle, proveedor_id, token_hash)
  select ci.consulta_id, ci.id, p_inicio, p.email,
         case when p_enviado then 'enviado'::public.estado_recordatorio else 'error'::public.estado_recordatorio end,
         left(p_detalle, 500), left(p_proveedor_id, 100),
         case when p_enviado then p_token_hash end
  from public.citas ci
  join public.pacientes p on p.id = ci.paciente_id
  where ci.id = p_cita_id and p.email is not null
  on conflict (cita_id, inicio) where estado = 'enviado' do nothing;
end;
$$;

revoke all on function public.avisos_cita_pendientes(text) from public, authenticated;
revoke all on function public.registrar_aviso_cita(text, uuid, timestamptz, boolean, text, text, text) from public, authenticated;
grant execute on function public.avisos_cita_pendientes(text) to anon;
grant execute on function public.registrar_aviso_cita(text, uuid, timestamptz, boolean, text, text, text) to anon;

-------------------------------------------------------------------------------
-- Página pública de confirmación (sin sesión): ver y confirmar con el enlace.
-------------------------------------------------------------------------------
create function private.aviso_por_enlace(p_enlace text)
returns public.avisos_cita
language sql
stable
security definer
set search_path = ''
as $$
  select a.*
  from public.avisos_cita a
  join public.citas ci on ci.id = a.cita_id and ci.inicio = a.inicio
  where p_enlace is not null
    and length(p_enlace) between 20 and 100
    and a.estado = 'enviado'
    and a.token_hash = encode(extensions.digest(p_enlace, 'sha256'), 'hex')
    and ci.inicio > now() - interval '12 hours'
  limit 1;
$$;

revoke all on function private.aviso_por_enlace(text) from public;

create function public.ver_confirmacion_cita(p_enlace text)
returns table (
  inicio timestamptz,
  duracion_min int,
  estado public.estado_cita,
  paciente_nombre text,
  consulta_nombre text,
  consulta_telefono text,
  consulta_direccion text
)
language sql
stable
security definer
set search_path = ''
as $$
  select ci.inicio, ci.duracion_min, ci.estado,
         split_part(btrim(p.nombres), ' ', 1),
         c.nombre, c.telefono, c.direccion
  from private.aviso_por_enlace(p_enlace) a
  join public.citas ci on ci.id = a.cita_id
  join public.pacientes p on p.id = ci.paciente_id
  join public.consultas c on c.id = ci.consulta_id
  where a.id is not null;
$$;

create function public.confirmar_asistencia_cita(p_enlace text)
returns public.estado_cita
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_aviso public.avisos_cita;
  v_estado public.estado_cita;
begin
  v_aviso := private.aviso_por_enlace(p_enlace);
  if v_aviso.id is null then
    raise exception 'Enlace no válido' using errcode = 'P0002';
  end if;

  update public.citas
  set estado = 'confirmada'
  where id = v_aviso.cita_id and estado = 'agendada'
  returning estado into v_estado;

  if v_estado is null then
    select estado into v_estado from public.citas where id = v_aviso.cita_id;
  else
    update public.avisos_cita set confirmada_at = now() where id = v_aviso.id;
  end if;
  return v_estado;
end;
$$;

revoke all on function public.ver_confirmacion_cita(text) from public;
revoke all on function public.confirmar_asistencia_cita(text) from public;
grant execute on function public.ver_confirmacion_cita(text) to anon, authenticated;
grant execute on function public.confirmar_asistencia_cita(text) to anon, authenticated;
