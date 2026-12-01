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
| 2 | Agenda de citas y controles (fecha aproximada o exacta) | Pendiente |
| 3 | Recetas crónicas, exámenes por tratamiento, receta PDF (Chile) | Pendiente |
| 4 | Recordatorio automático por correo antes de cada control (Resend) | Pendiente |
| 5 | Publicación en Vercel e instalación en el teléfono | ✅ |

## Qué hace la fase 1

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
