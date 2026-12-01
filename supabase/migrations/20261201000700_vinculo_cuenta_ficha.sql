-- Unión de la cuenta del paciente (portal) con su ficha en cada consulta.
--
-- Una ficha queda unida a una cuenta cuando tienen el mismo RUT y el mismo
-- correo (automático), o cuando el médico la vincula a mano desde la ficha
-- (mismo RUT, otro correo). El RUT no es secreto, por eso no basta solo con él.
-- Con la ficha unida, el paciente ve en su portal sus horas y su próximo
-- control (nunca la ficha clínica ni las notas).

alter table public.pacientes
  add column cuenta_id uuid references public.cuentas_paciente (id) on delete set null;

create index pacientes_cuenta_idx on public.pacientes (cuenta_id);

-- La unión solo la deciden las reglas de abajo (o el médico vía función):
-- la columna cuenta_id no se puede escribir directamente.
revoke update on public.pacientes from authenticated;
grant update (rut, nombres, apellidos, fecha_nacimiento, sexo, email, telefono, direccion,
  comuna, prevision, acepta_recordatorios)
  on public.pacientes to authenticated;

-- Cuenta con el mismo RUT y el mismo correo (o null).
create function private.cuenta_que_calza(p_rut text, p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.cuentas_paciente
  where rut = p_rut and p_email is not null and lower(email) = lower(p_email);
$$;
revoke all on function private.cuenta_que_calza(text, text) from public;

-- El trigger vuelve a unir si calzan RUT y correo; al desvincular a mano se
-- respeta la decisión del médico mientras no cambien esos datos.
create function private.pacientes_unir_cuenta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.cuenta_id := private.cuenta_que_calza(new.rut, new.email);
  elsif new.rut is distinct from old.rut or new.email is distinct from old.email then
    -- Cambiaron los datos que identifican al paciente: se recalcula.
    new.cuenta_id := private.cuenta_que_calza(new.rut, new.email);
  elsif new.cuenta_id is not null and not exists (
    select 1 from public.cuentas_paciente where id = new.cuenta_id and rut = new.rut
  ) then
    new.cuenta_id := null;
  end if;
  return new;
end;
$$;

create trigger pacientes_unir_cuenta
  before insert or update on public.pacientes
  for each row execute function private.pacientes_unir_cuenta();

-- Cuando un paciente crea su cuenta, se une a las fichas que ya existían
-- con su RUT y su correo.
create function private.cuentas_unir_fichas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.pacientes
  set cuenta_id = new.id
  where rut = new.rut
    and cuenta_id is null
    and email is not null
    and lower(email) = lower(new.email);
  return new;
end;
$$;

create trigger cuentas_unir_fichas
  after insert on public.cuentas_paciente
  for each row execute function private.cuentas_unir_fichas();

-- Fichas que ya existen hoy.
update public.pacientes p
set cuenta_id = c.id
from public.cuentas_paciente c
where c.rut = p.rut and p.email is not null and lower(c.email) = lower(p.email);

-------------------------------------------------------------------------------
-- Médico: ver el estado y vincular o desvincular a mano
-------------------------------------------------------------------------------

-- Estado de la cuenta para una ficha. Muestra el correo de la cuenta
-- enmascarado, solo para que el médico reconozca si es su paciente.
create function public.estado_cuenta_ficha(p_paciente uuid)
returns table (vinculada boolean, hay_cuenta boolean, email_cuenta text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.cuenta_id is not null,
    c.id is not null,
    case when c.id is null then null
         else left(split_part(c.email, '@', 1), 2) || '•••@' || split_part(c.email, '@', 2)
    end
  from public.pacientes p
  left join public.cuentas_paciente c on c.rut = p.rut
  where p.id = p_paciente
    and p.consulta_id = (select private.mi_consulta_id());
$$;

create function public.vincular_cuenta_ficha(p_paciente uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.es_medico()) then
    raise exception 'SOLO_MEDICO' using errcode = '42501';
  end if;
  update public.pacientes p
  set cuenta_id = c.id
  from public.cuentas_paciente c
  where p.id = p_paciente
    and p.consulta_id = (select private.mi_consulta_id())
    and c.rut = p.rut;
  if not found then
    raise exception 'SIN_CUENTA' using errcode = 'P0001';
  end if;
end;
$$;

create function public.desvincular_cuenta_ficha(p_paciente uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.es_medico()) then
    raise exception 'SOLO_MEDICO' using errcode = '42501';
  end if;
  update public.pacientes
  set cuenta_id = null
  where id = p_paciente
    and consulta_id = (select private.mi_consulta_id());
end;
$$;

-------------------------------------------------------------------------------
-- Paciente: sus horas y su próximo control en todas sus fichas unidas
-------------------------------------------------------------------------------

create function public.mis_citas()
returns table (
  cita_id uuid,
  inicio timestamptz,
  duracion_min int,
  estado public.estado_cita,
  motivo text,
  consulta_nombre text,
  medico_nombre text,
  especialidad text,
  direccion text,
  comuna text,
  telefono text
)
language sql
stable
security definer
set search_path = ''
as $$
  select ci.id, ci.inicio, ci.duracion_min, ci.estado, ci.motivo, c.nombre, m.nombre_completo,
         c.especialidad, c.direccion, c.comuna, c.telefono
  from public.pacientes p
  join public.citas ci on ci.paciente_id = p.id and ci.consulta_id = p.consulta_id
  join public.consultas c on c.id = p.consulta_id
  left join lateral (
    select mi.nombre_completo from public.miembros mi
    where mi.consulta_id = c.id and mi.rol = 'medico'
    order by mi.created_at
    limit 1
  ) m on true
  where p.cuenta_id = (select auth.uid())
    and ci.inicio > now() - interval '1 year'
  order by ci.inicio
  limit 200;
$$;

create function public.mis_controles()
returns table (
  control_id uuid,
  fecha_objetivo date,
  estado public.estado_control,
  examenes text,
  cita_inicio timestamptz,
  consulta_nombre text,
  medico_nombre text,
  especialidad text,
  telefono text
)
language sql
stable
security definer
set search_path = ''
as $$
  select k.id, k.fecha_objetivo, k.estado, k.examenes, ci.inicio, c.nombre, m.nombre_completo,
         c.especialidad, c.telefono
  from public.pacientes p
  join public.controles k on k.paciente_id = p.id and k.consulta_id = p.consulta_id
  join public.consultas c on c.id = p.consulta_id
  left join public.citas ci on ci.id = k.cita_id
  left join lateral (
    select mi.nombre_completo from public.miembros mi
    where mi.consulta_id = c.id and mi.rol = 'medico'
    order by mi.created_at
    limit 1
  ) m on true
  where p.cuenta_id = (select auth.uid())
    and k.estado in ('pendiente', 'agendado')
  order by k.fecha_objetivo;
$$;

-- mis_solicitudes ahora también devuelve el id de la cita (para no repetirla
-- con las horas de mis_citas).
drop function public.mis_solicitudes();
create function public.mis_solicitudes()
returns table (
  id uuid,
  estado public.estado_solicitud,
  created_at timestamptz,
  motivo text,
  dias text[],
  franja text,
  comentario text,
  respuesta text,
  respondida_at timestamptz,
  consulta_id uuid,
  medico_nombre text,
  especialidad text,
  consulta_nombre text,
  direccion text,
  comuna text,
  telefono text,
  cita_id uuid,
  cita_inicio timestamptz,
  cita_estado public.estado_cita
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.estado, s.created_at, s.motivo, s.dias, s.franja, s.comentario, s.respuesta,
         s.respondida_at, c.id, m.nombre_completo, c.especialidad, c.nombre, c.direccion, c.comuna,
         c.telefono, ci.id, ci.inicio, ci.estado
  from public.solicitudes s
  join public.consultas c on c.id = s.consulta_id
  left join public.citas ci on ci.id = s.cita_id
  left join lateral (
    select mi.nombre_completo from public.miembros mi
    where mi.consulta_id = c.id and mi.rol = 'medico'
    order by mi.created_at
    limit 1
  ) m on true
  where s.paciente_cuenta_id = (select auth.uid())
  order by s.created_at desc
  limit 100;
$$;

revoke all on function public.estado_cuenta_ficha(uuid) from public, anon;
revoke all on function public.vincular_cuenta_ficha(uuid) from public, anon;
revoke all on function public.desvincular_cuenta_ficha(uuid) from public, anon;
revoke all on function public.mis_citas() from public, anon;
revoke all on function public.mis_controles() from public, anon;
revoke all on function public.mis_solicitudes() from public, anon;
grant execute on function public.estado_cuenta_ficha(uuid) to authenticated;
grant execute on function public.vincular_cuenta_ficha(uuid) to authenticated;
grant execute on function public.desvincular_cuenta_ficha(uuid) to authenticated;
grant execute on function public.mis_citas() to authenticated;
grant execute on function public.mis_controles() to authenticated;
grant execute on function public.mis_solicitudes() to authenticated;
