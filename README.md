# Agenda Med

Agenda personal para médicos que hacen seguimiento de tratamientos crónicos
(por ejemplo, reumatología): pacientes, controles, recetas y recordatorios
automáticos por correo. Es una app web instalable (PWA): en iPhone se abre en
Safari y se agrega con **Compartir → Agregar a pantalla de inicio**. Funciona
igual en Android y en computador.

**App publicada:** https://agenda-med.vercel.app (Vercel, región São Paulo).
Cada push a la rama principal del repositorio se publica automáticamente.

## Estado

| Fase | Contenido | Estado |
| --- | --- | --- |
| 1 | Login, roles médico/secretaria, fichas de pacientes | ✅ |
| 2 | Agenda de citas y controles (fecha aproximada o exacta) | ✅ |
| 3 | Recetas crónicas, exámenes por tratamiento, receta PDF (Chile) | Pendiente |
| 4 | Recordatorio automático por correo antes de cada control (Resend) | ✅ (falta llave de Resend) |
| 5 | Publicación en Vercel e instalación en el teléfono | ✅ |

## Qué hace la app

### Agenda y controles (fase 2)

- **Agenda** por día con tira semanal. Cada cita tiene fecha, hora, duración,
  motivo y estado (agendada, confirmada, atendida, no asistió, cancelada).
  Si la hora choca con otra cita, avisa y permite agendar igual.
- **Próximo control**: desde la ficha se indica «en 1, 2, 3, 6 meses o 1 año»
  (o una fecha), los exámenes que debe traer y con cuántos días de anticipación
  avisarle por correo (7 por defecto). Cada paciente tiene un solo control activo.
- Al agendar la hora del control, el control toma la fecha exacta. Si la cita se
  marca atendida, el control queda realizado; si se cancela o no asiste, vuelve a
  quedar pendiente para reagendarlo.
- **Controles**: lista de pacientes que deben volver, con los atrasados primero.

### Vistas y apariencia

- La agenda se ve por **día, semana, mes o año**; en Ajustes se elige con cuál abre.
- **Tema claro, oscuro o automático** (sigue al teléfono), guardado en cada dispositivo.

### Recordatorios por correo (fase 4)

- Todos los días a las 12:00 UTC (9:00 en Chile en verano, 8:00 en invierno) Vercel
  llama a `/api/recordatorios`, que envía un correo a cada paciente cuyo control
  cae entre hoy y hoy + «días de aviso», si autorizó recordatorios y tiene correo.
- Si el control ya tiene hora, el correo indica día y hora; si no, pide reservarla.
  Incluye los exámenes que debe traer y los datos de contacto de la consulta.
- Cada envío queda en el historial (pantalla Consulta y ficha del paciente) y no
  se repite. Si un día falla, al siguiente se pone al día.
- La tarea no usa llaves de administrador: llama a dos funciones de la base que
  exigen el token `CRON_SECRET` (en la base solo se guarda su hash SHA-256).

Variables en Vercel:

| Variable | Para qué |
| --- | --- |
| `CRON_SECRET` | Token de la tarea diaria (ya configurado). |
| `RESEND_API_KEY` | Llave de Resend para enviar correos. **Falta agregarla.** |
| `RECORDATORIOS_REMITENTE` | Correo remitente con dominio verificado en Resend (ej. `recordatorios@tudominio.cl`). Sin esto se usa el modo prueba de Resend, que solo entrega al dueño de la cuenta. |

### Pacientes y equipo (fase 1)

- **Registro y login.** El médico se registra y se crea su consulta. Invita a su
  secretaria desde «Consulta»; ella se registra con «Me invitaron» usando ese correo.
- **Pacientes.** Lista con búsqueda por nombre o RUT (sin importar tildes),
  ficha con datos de contacto, previsión y consentimiento para recordatorios.
  El RUT se valida (módulo 11) en la app y en la base de datos.
- **Ficha clínica y notas de consulta**, visibles solo para el médico.

### Quién ve qué

| | Médico | Secretaria |
| --- | :---: | :---: |
| Lista y datos de contacto de pacientes | ✅ | ✅ |
| Agenda, citas y controles | ✅ | ✅ |
| Eliminar citas | ✅ | ❌ |
| Registrar / editar pacientes | ✅ | ✅ |
| Eliminar pacientes | ✅ | ❌ |
| Ficha clínica y notas | ✅ | ❌ |
| Invitar o quitar acceso al equipo | ✅ | ❌ |

Estas reglas se aplican en la base de datos con políticas RLS de Postgres, no
solo en la interfaz: cada consulta solo puede leer sus propios datos.

## Tecnología

- [Next.js 16](https://nextjs.org) (App Router, Cache Components) + TypeScript + Tailwind CSS 4
- [Supabase](https://supabase.com): Postgres, autenticación y RLS
  (proyecto `agenda-med`, región São Paulo)
- Pruebas unitarias con Vitest

## Desarrollo local

```bash
cp .env.example .env.local
npm install
npm run dev        # http://localhost:3000
npm test           # pruebas unitarias
npm run lint
npm run build
```

## Base de datos

Las migraciones están en `supabase/migrations/` y ya están aplicadas al
proyecto. Si cambias el esquema, regenera `src/lib/supabase/database.types.ts`.

## Configuración de Supabase Auth

En el panel de Supabase → **Authentication → URL Configuration**:

- **Site URL**: `https://agenda-med.vercel.app`
- **Redirect URLs**: `https://agenda-med.vercel.app/**`

Sin esto, el enlace del correo de confirmación apunta a `localhost`.
