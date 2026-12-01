-- Las funciones de la tarea diaria solo las llama /api/recordatorios (rol anon,
-- con el token secreto). Los usuarios con sesión no las necesitan.
-- (Supabase otorga EXECUTE a authenticated por defecto en el esquema public.)
revoke execute on function public.recordatorios_pendientes(text) from authenticated;
revoke execute on function public.registrar_recordatorio(text, uuid, date, boolean, text, text) from authenticated;
