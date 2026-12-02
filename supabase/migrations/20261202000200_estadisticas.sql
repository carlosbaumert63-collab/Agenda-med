-- Estadísticas de la consulta (últimos 12 meses). La función corre con los
-- permisos de quien la llama (security invoker): las políticas RLS limitan
-- todo a su consulta, y los diagnósticos (notas clínicas) solo los ve el médico.

create function public.estadisticas_consulta()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
with
hoy as (select (now() at time zone 'America/Santiago')::date as d),
meses as (
  select generate_series(
    date_trunc('month', (select d from hoy)) - interval '11 months',
    date_trunc('month', (select d from hoy)),
    interval '1 month'
  )::date as mes
),
desde as (select ((select min(mes) from meses)::timestamp at time zone 'America/Santiago') as t),
citas_mes as (
  select
    date_trunc('month', ci.inicio at time zone 'America/Santiago')::date as mes,
    count(*) filter (where ci.estado = 'atendida') as atendidas,
    count(*) filter (where ci.estado = 'no_asistio') as no_asistio,
    count(*) filter (where ci.estado = 'cancelada') as canceladas,
    count(*) filter (where ci.estado in ('agendada', 'confirmada')) as sin_cerrar
  from public.citas ci
  where ci.inicio >= (select t from desde)
  group by 1
),
nuevos_mes as (
  select date_trunc('month', p.created_at at time zone 'America/Santiago')::date as mes, count(*) as nuevos
  from public.pacientes p
  where p.created_at >= (select t from desde)
  group by 1
)
select jsonb_build_object(
  'por_mes', (
    select jsonb_agg(jsonb_build_object(
      'mes', to_char(m.mes, 'YYYY-MM'),
      'atendidas', coalesce(c.atendidas, 0),
      'no_asistio', coalesce(c.no_asistio, 0),
      'canceladas', coalesce(c.canceladas, 0),
      'sin_cerrar', coalesce(c.sin_cerrar, 0),
      'nuevos', coalesce(n.nuevos, 0)
    ) order by m.mes)
    from meses m
    left join citas_mes c using (mes)
    left join nuevos_mes n using (mes)
  ),
  'pacientes', (select count(*) from public.pacientes),
  'controles_atrasados', (
    select count(*) from public.controles k
    where k.estado = 'pendiente' and k.fecha_objetivo < (select d from hoy)
  ),
  'controles_proximos', (
    select count(*) from public.controles k
    where k.estado in ('pendiente', 'agendado')
      and k.fecha_objetivo between (select d from hoy) and (select d from hoy) + 30
  ),
  'citas_proxima_semana', (
    select count(*) from public.citas ci
    where ci.estado in ('agendada', 'confirmada') and ci.inicio >= now() and ci.inicio < now() + interval '7 days'
  ),
  'avisos_cita_90', (
    select count(*) from public.avisos_cita a
    where a.estado = 'enviado' and a.created_at >= now() - interval '90 days'
  ),
  'confirmadas_por_correo_90', (
    select count(*) from public.avisos_cita a
    where a.confirmada_at is not null and a.created_at >= now() - interval '90 days'
  ),
  'prevision', (
    select coalesce(jsonb_agg(jsonb_build_object('prevision', x.prevision, 'cantidad', x.cantidad)
      order by x.cantidad desc, x.prevision), '[]'::jsonb)
    from (
      select coalesce(nullif(btrim(p.prevision), ''), 'Sin dato') as prevision, count(*) as cantidad
      from public.pacientes p
      group by 1
    ) x
  ),
  'diagnosticos', (
    select coalesce(jsonb_agg(jsonb_build_object('diagnostico', x.diagnostico, 'pacientes', x.pacientes)
      order by x.pacientes desc, x.diagnostico), '[]'::jsonb)
    from (
      select min(btrim(n.diagnostico)) as diagnostico, count(distinct n.paciente_id) as pacientes
      from public.notas_clinicas n
      where n.diagnostico is not null and btrim(n.diagnostico) <> ''
      group by lower(btrim(n.diagnostico))
      order by 2 desc, 1
      limit 8
    ) x
  )
);
$$;

revoke all on function public.estadisticas_consulta() from public, anon;
grant execute on function public.estadisticas_consulta() to authenticated;
