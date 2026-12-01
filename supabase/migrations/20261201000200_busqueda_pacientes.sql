-- Búsqueda de pacientes sin importar tildes ni mayúsculas
-- ("perez" encuentra a "Pérez"), por nombre, apellidos o RUT.

create extension if not exists unaccent with schema extensions;

create function private.texto_busqueda(texto text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, texto));
$$;

revoke all on function private.texto_busqueda(text) from public;
grant execute on function private.texto_busqueda(text) to authenticated;

alter table public.pacientes
  add column busqueda text generated always as (
    private.texto_busqueda(nombres || ' ' || apellidos || ' ' || rut)
  ) stored;
