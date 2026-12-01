-- Portal de pacientes (versión de prueba)
-- El paciente crea su cuenta, busca médicos que aparecen en el buscador y
-- les pide hora indicando qué días y horario le acomodan. El médico o la
-- secretaria acepta (eligiendo la hora exacta: se crea la ficha y la cita)
-- o rechaza la solicitud.
--
-- Toda escritura del portal pasa por funciones SECURITY DEFINER que validan
-- quién llama; las tablas nuevas solo tienen políticas de lectura.

-------------------------------------------------------------------------------
-- Perfil público del médico (por consulta)
-------------------------------------------------------------------------------

alter table public.consultas
  add column especialidad text check (char_length(especialidad) between 1 and 80),
  add column comuna text check (char_length(comuna) between 1 and 80),
  add column previsiones text[] not null default '{}'
    check (previsiones <@ array['Fonasa', 'Isapre', 'Particular']::text[]),
  add column valor_consulta int check (valor_consulta between 0 and 10000000),
  add column visible_en_buscador boolean not null default false,
  add constraint consultas_visible_requiere_especialidad
    check (not visible_en_buscador or especialidad is not null);

grant update (especialidad, comuna, previsiones, valor_consulta, visible_en_buscador)
  on public.consultas to authenticated;

-------------------------------------------------------------------------------
-- Cuentas de paciente
-------------------------------------------------------------------------------

create table public.cuentas_paciente (
  id uuid primary key references auth.users (id) on delete cascade,
  rut text not null unique check (private.rut_valido(rut)),
  nombres text not null check (char_length(nombres) between 1 and 100),
  apellidos text not null check (char_length(apellidos) between 1 and 100),
  telefono text check (char_length(telefono) <= 30),
  email text not null,
  created_at timestamptz not null default now()
);

-------------------------------------------------------------------------------
-- Solicitudes de hora
-------------------------------------------------------------------------------

create type public.estado_solicitud as enum ('pendiente', 'aceptada', 'rechazada', 'cancelada');

create table public.solicitudes (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null references public.consultas (id) on delete cascade,
  paciente_cuenta_id uuid not null references public.cuentas_paciente (id) on delete cascade,
  motivo text not null check (char_length(motivo) between 1 and 200),
  dias text[] not null default '{}'
    check (dias <@ array['lun', 'mar', 'mie', 'jue', 'vie', 'sab']::text[]),
  franja text not null default 'cualquiera' check (franja in ('manana', 'tarde', 'cualquiera')),
  comentario text check (char_length(comentario) <= 500),
  -- Consentimiento del propio paciente para recibir recordatorios por correo.
  acepta_recordatorios boolean not null default false,
  estado public.estado_solicitud not null default 'pendiente',
  respuesta text check (char_length(respuesta) <= 500),
  paciente_id uuid,
  cita_id uuid,
  respondida_por uuid references auth.users (id) on delete set null,
  respondida_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (paciente_id, consulta_id)
    references public.pacientes (id, consulta_id) on delete set null (paciente_id),
  foreign key (cita_id, consulta_id)
    references public.citas (id, consulta_id) on delete set null (cita_id)
);

create index solicitudes_consulta_idx on public.solicitudes (consulta_id, estado, created_at desc);
create index solicitudes_cuenta_idx on public.solicitudes (paciente_cuenta_id, created_at desc);
create index solicitudes_paciente_idx on public.solicitudes (paciente_id, consulta_id);
create index solicitudes_cita_idx on public.solicitudes (cita_id, consulta_id);
create index solicitudes_respondida_por_idx on public.solicitudes (respondida_por);
-- Una sola solicitud pendiente por paciente y médico.
create unique index solicitudes_pendiente_unica_idx
  on public.solicitudes (consulta_id, paciente_cuenta_id) where estado = 'pendiente';

-------------------------------------------------------------------------------
-- Permisos y políticas (solo lectura; las escrituras van por funciones)
-------------------------------------------------------------------------------

alter table public.cuentas_paciente enable row level security;
alter table public.solicitudes enable row level security;

revoke all on public.cuentas_paciente, public.solicitudes from anon, authenticated;
grant select on public.cuentas_paciente to authenticated;
grant update (nombres, apellidos, telefono) on public.cuentas_paciente to authenticated;
grant select on public.solicitudes to authenticated;

create policy "Paciente ve su cuenta"
  on public.cuentas_paciente for select to authenticated
  using (id = (select auth.uid()));

create policy "Paciente edita su cuenta"
  on public.cuentas_paciente for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Consulta ve a quien le pidió hora"
  on public.cuentas_paciente for select to authenticated
  using (exists (
    select 1 from public.solicitudes s
    where s.paciente_cuenta_id = cuentas_paciente.id
      and s.consulta_id = (select private.mi_consulta_id())
  ));

create policy "Paciente ve sus solicitudes"
  on public.solicitudes for select to authenticated
  using (paciente_cuenta_id = (select auth.uid()));

create policy "Consulta ve sus solicitudes"
  on public.solicitudes for select to authenticated
  using (consulta_id = (select private.mi_consulta_id()));

-------------------------------------------------------------------------------
-- Registro: cuentas de paciente
-------------------------------------------------------------------------------

create or replace function private.al_crear_usuario()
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
  v_rut text;
begin
  -- Paciente: solo crea su cuenta de paciente (no entra a ninguna consulta).
  if new.raw_user_meta_data ->> 'modo' = 'paciente' then
    v_rut := upper(trim(new.raw_user_meta_data ->> 'rut'));
    if not private.rut_valido(v_rut) then
      raise exception 'RUT_INVALIDO' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.cuentas_paciente where rut = v_rut) then
      raise exception 'RUT_REGISTRADO' using errcode = 'P0001';
    end if;
    insert into public.cuentas_paciente (id, rut, nombres, apellidos, telefono, email)
    values (
      new.id,
      v_rut,
      left(trim(new.raw_user_meta_data ->> 'nombres'), 100),
      left(trim(new.raw_user_meta_data ->> 'apellidos'), 100),
      nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'telefono', '')), 30), ''),
      v_email
    );
    return new;
  end if;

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

-------------------------------------------------------------------------------
-- Buscador de médicos
-------------------------------------------------------------------------------

-- Médicos visibles en el buscador, con filtros opcionales. Solo devuelve los
-- datos públicos del perfil (nunca datos de pacientes ni de la agenda).
create function public.buscar_medicos(
  p_texto text default null,
  p_especialidad text default null,
  p_comuna text default null,
  p_prevision text default null,
  p_valor_max int default null,
  p_consulta uuid default null
)
returns table (
  consulta_id uuid,
  medico_nombre text,
  especialidad text,
  consulta_nombre text,
  direccion text,
  comuna text,
  previsiones text[],
  valor_consulta int
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, m.nombre_completo, c.especialidad, c.nombre, c.direccion, c.comuna,
         c.previsiones, c.valor_consulta
  from public.consultas c
  join lateral (
    select mi.nombre_completo from public.miembros mi
    where mi.consulta_id = c.id and mi.rol = 'medico'
    order by mi.created_at
    limit 1
  ) m on true
  where (select auth.uid()) is not null
    and c.visible_en_buscador
    and (p_consulta is null or c.id = p_consulta)
    and (nullif(trim(p_especialidad), '') is null or c.especialidad = trim(p_especialidad))
    and (nullif(trim(p_comuna), '') is null
         or private.texto_busqueda(c.comuna) = private.texto_busqueda(trim(p_comuna)))
    and (nullif(trim(p_prevision), '') is null or trim(p_prevision) = any (c.previsiones))
    and (p_valor_max is null or c.valor_consulta <= p_valor_max)
    and not exists (
      select 1
      from unnest(string_to_array(private.texto_busqueda(coalesce(trim(p_texto), '')), ' ')) as palabra
      where palabra <> ''
        and strpos(
          private.texto_busqueda(m.nombre_completo || ' ' || c.nombre || ' ' || c.especialidad),
          palabra
        ) = 0
    )
  order by m.nombre_completo
  limit 50;
$$;

-- Valores disponibles para los filtros (especialidades y comunas con médicos visibles).
create function public.opciones_buscador()
returns table (tipo text, valor text)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct 'especialidad', c.especialidad
  from public.consultas c
  where (select auth.uid()) is not null and c.visible_en_buscador
  union
  select distinct 'comuna', c.comuna
  from public.consultas c
  where (select auth.uid()) is not null and c.visible_en_buscador and c.comuna is not null
  order by 1, 2;
$$;

-------------------------------------------------------------------------------
-- Pedir hora (paciente)
-------------------------------------------------------------------------------

create function public.pedir_hora(
  p_consulta uuid,
  p_motivo text,
  p_dias text[],
  p_franja text,
  p_comentario text,
  p_acepta_recordatorios boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
begin
  if v_uid is null or not exists (select 1 from public.cuentas_paciente where id = v_uid) then
    raise exception 'SOLO_PACIENTES' using errcode = '42501';
  end if;
  if not exists (select 1 from public.consultas where id = p_consulta and visible_en_buscador) then
    raise exception 'MEDICO_NO_DISPONIBLE' using errcode = 'P0001';
  end if;
  if (select count(*) from public.solicitudes
      where paciente_cuenta_id = v_uid and created_at > now() - interval '1 day') >= 10 then
    raise exception 'DEMASIADAS_SOLICITUDES' using errcode = 'P0001';
  end if;

  insert into public.solicitudes
    (consulta_id, paciente_cuenta_id, motivo, dias, franja, comentario, acepta_recordatorios)
  values (
    p_consulta,
    v_uid,
    trim(p_motivo),
    coalesce(p_dias, '{}'),
    coalesce(p_franja, 'cualquiera'),
    nullif(trim(coalesce(p_comentario, '')), ''),
    coalesce(p_acepta_recordatorios, false)
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- Solicitudes del paciente que llama, con los datos del médico y de la cita.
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
         c.telefono, ci.inicio, ci.estado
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

create function public.cancelar_solicitud(p_solicitud uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.solicitudes
  set estado = 'cancelada'
  where id = p_solicitud
    and paciente_cuenta_id = (select auth.uid())
    and estado = 'pendiente';
  if not found then
    raise exception 'NO_SE_PUEDE_CANCELAR' using errcode = 'P0001';
  end if;
end;
$$;

-------------------------------------------------------------------------------
-- Responder solicitudes (médico o secretaria)
-------------------------------------------------------------------------------

-- Acepta: busca la ficha del paciente por RUT (o la crea con los datos de su
-- cuenta), agenda la cita en la hora elegida y marca la solicitud.
create function public.aceptar_solicitud(
  p_solicitud uuid,
  p_inicio timestamptz,
  p_duracion int,
  p_respuesta text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_consulta uuid := private.mi_consulta_id();
  v_sol public.solicitudes%rowtype;
  v_cuenta public.cuentas_paciente%rowtype;
  v_paciente uuid;
  v_cita uuid;
begin
  if v_consulta is null then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  select * into v_sol from public.solicitudes
  where id = p_solicitud and consulta_id = v_consulta
  for update;
  if not found then
    raise exception 'NO_ENCONTRADA' using errcode = 'P0001';
  end if;
  if v_sol.estado <> 'pendiente' then
    raise exception 'YA_RESPONDIDA' using errcode = 'P0001';
  end if;

  select * into v_cuenta from public.cuentas_paciente where id = v_sol.paciente_cuenta_id;

  select id into v_paciente from public.pacientes
  where consulta_id = v_consulta and rut = v_cuenta.rut;

  if found then
    -- Completa datos faltantes sin pisar lo que ya registró la consulta.
    update public.pacientes
    set email = coalesce(email, v_cuenta.email),
        telefono = coalesce(telefono, v_cuenta.telefono),
        acepta_recordatorios = acepta_recordatorios or v_sol.acepta_recordatorios
    where id = v_paciente;
  else
    insert into public.pacientes
      (consulta_id, rut, nombres, apellidos, email, telefono, acepta_recordatorios)
    values (
      v_consulta, v_cuenta.rut, v_cuenta.nombres, v_cuenta.apellidos, v_cuenta.email,
      v_cuenta.telefono, v_sol.acepta_recordatorios
    )
    returning id into v_paciente;
  end if;

  insert into public.citas (consulta_id, paciente_id, inicio, duracion_min, motivo, notas)
  values (
    v_consulta, v_paciente, p_inicio, p_duracion, v_sol.motivo,
    'Pedida por el paciente en Agenda Med.' ||
      coalesce(' Comentario: ' || v_sol.comentario, '')
  )
  returning id into v_cita;

  update public.solicitudes
  set estado = 'aceptada',
      respuesta = nullif(trim(coalesce(p_respuesta, '')), ''),
      paciente_id = v_paciente,
      cita_id = v_cita,
      respondida_por = (select auth.uid()),
      respondida_at = now()
  where id = p_solicitud;

  return v_cita;
end;
$$;

create function public.rechazar_solicitud(p_solicitud uuid, p_respuesta text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.solicitudes
  set estado = 'rechazada',
      respuesta = nullif(trim(coalesce(p_respuesta, '')), ''),
      respondida_por = (select auth.uid()),
      respondida_at = now()
  where id = p_solicitud
    and consulta_id = private.mi_consulta_id()
    and estado = 'pendiente';
  if not found then
    raise exception 'YA_RESPONDIDA' using errcode = 'P0001';
  end if;
end;
$$;

-------------------------------------------------------------------------------
-- Aviso por correo al médico (lo llama el servidor con el token de la tarea)
-------------------------------------------------------------------------------

-- El correo de aviso del médico no se expone a pacientes: solo el servidor,
-- que tiene el token, puede leerlo.
create function public.aviso_nueva_solicitud(p_token text, p_solicitud uuid)
returns table (
  email_aviso text,
  consulta_nombre text,
  paciente_nombre text,
  motivo text,
  dias text[],
  franja text,
  comentario text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.token_tarea_valido(p_token) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  return query
  select coalesce(c.email_contacto, med.email), c.nombre, cp.nombres || ' ' || cp.apellidos,
         s.motivo, s.dias, s.franja, s.comentario
  from public.solicitudes s
  join public.consultas c on c.id = s.consulta_id
  join public.cuentas_paciente cp on cp.id = s.paciente_cuenta_id
  left join lateral (
    select m.email from public.miembros m
    where m.consulta_id = c.id and m.rol = 'medico'
    order by m.created_at
    limit 1
  ) med on true
  where s.id = p_solicitud
    and s.estado = 'pendiente'
    and s.created_at > now() - interval '1 hour';
end;
$$;

-------------------------------------------------------------------------------
-- Permisos de las funciones
-------------------------------------------------------------------------------

revoke all on function public.buscar_medicos(text, text, text, text, int, uuid) from public, anon;
revoke all on function public.opciones_buscador() from public, anon;
revoke all on function public.pedir_hora(uuid, text, text[], text, text, boolean) from public, anon;
revoke all on function public.mis_solicitudes() from public, anon;
revoke all on function public.cancelar_solicitud(uuid) from public, anon;
revoke all on function public.aceptar_solicitud(uuid, timestamptz, int, text) from public, anon;
revoke all on function public.rechazar_solicitud(uuid, text) from public, anon;
revoke all on function public.aviso_nueva_solicitud(text, uuid) from public, authenticated;

grant execute on function public.buscar_medicos(text, text, text, text, int, uuid) to authenticated;
grant execute on function public.opciones_buscador() to authenticated;
grant execute on function public.pedir_hora(uuid, text, text[], text, text, boolean) to authenticated;
grant execute on function public.mis_solicitudes() to authenticated;
grant execute on function public.cancelar_solicitud(uuid) to authenticated;
grant execute on function public.aceptar_solicitud(uuid, timestamptz, int, text) to authenticated;
grant execute on function public.rechazar_solicitud(uuid, text) to authenticated;
grant execute on function public.aviso_nueva_solicitud(text, uuid) to anon;
