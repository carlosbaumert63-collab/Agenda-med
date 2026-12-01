-- Verificación en dos pasos (TOTP).
-- Si un miembro de la consulta activó la verificación, su sesión debe estar en
-- nivel aal2 (contraseña + código) para ver o cambiar cualquier dato de la
-- consulta. Se aplica en las dos funciones en que se apoyan todas las
-- políticas RLS y funciones de la consulta: mi_consulta_id() y es_medico().

create function private.mfa_cumplida()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors f
      where f.user_id = (select auth.uid()) and f.status = 'verified'
    );
$$;

revoke all on function private.mfa_cumplida() from public;
grant execute on function private.mfa_cumplida() to authenticated;

create or replace function private.mi_consulta_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select consulta_id from public.miembros
  where id = (select auth.uid()) and (select private.mfa_cumplida());
$$;

create or replace function private.es_medico()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.miembros
    where id = (select auth.uid()) and rol = 'medico'
  ) and (select private.mfa_cumplida());
$$;

-- Para la app: ¿la sesión actual necesita ingresar el código?
create function public.necesita_codigo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not private.mfa_cumplida();
$$;

revoke all on function public.necesita_codigo() from public, anon;
grant execute on function public.necesita_codigo() to authenticated;
