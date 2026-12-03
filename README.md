# Agenda Med

Agenda personal para médicos que hacen seguimiento de tratamientos crónicos
(por ejemplo, reumatología): pacientes, controles, recetas y recordatorios
automáticos por correo. Es una app web instalable (PWA): en iPhone se abre en
Safari y se agrega con **Compartir → Agregar a pantalla de inicio**. Funciona
igual en Android y en computador.

**App publicada:** https://www.agendamed.site (Vercel, región São Paulo).
`agendamed.site` y `agenda-med.vercel.app` redirigen a esa dirección.
Cada push a la rama principal del repositorio se publica automáticamente.

## Estado

| Fase | Contenido | Estado |
| --- | --- | --- |
| 1 | Login, roles médico/secretaria, fichas de pacientes | ✅ |
| 2 | Agenda de citas y controles (fecha aproximada o exacta) | ✅ |
| 3 | Recetas crónicas, exámenes por tratamiento, receta PDF (Chile) | ✅ |
| 4 | Recordatorio automático por correo antes de cada control (Resend) | ✅ (modo prueba de Resend) |
| 5 | Publicación en Vercel e instalación en el teléfono | ✅ |
| — | Portal de pacientes: buscador de médicos y solicitudes de hora | 🧪 Versión de prueba |

## Qué hace la app

### Recetas (fase 3, solo médico)

- **Receta simple chilena en PDF** (media carta o carta): datos del médico (RUT y
  N° de registro de la Superintendencia de Salud), paciente (RUT y edad),
  diagnóstico opcional, «Rp.» con medicamento, indicación y cantidad, y línea de
  firma. Opcionalmente incluye la imagen de firma y timbre (Consulta → Datos
  para recetas; se guarda en un bucket privado de Supabase Storage).
- Lista de medicamentos reumatológicos frecuentes con indicación sugerida
  (los «__» marcan lo que falta completar); se puede escribir cualquier otro.
- Ver, compartir (WhatsApp, correo) y **renovar** (nueva receta igual) o
  **anular** (el PDF queda marcado «ANULADA»). Las recetas no se editan ni se
  borran.
- **Recetas crónicas** con vigencia (1 a 12 meses). En *Controles* aparece
  «Recetas por vencer» (30 días antes) con botón para renovar.
- **Plantillas de exámenes por medicamento** (Consulta → Plantillas), con
  sugerencias iniciales editables. En cada receta se sugieren los exámenes y se
  pueden sumar al próximo control (y por lo tanto al correo de recordatorio).
- **Orden de exámenes en PDF** (ficha → «Documentos» → «Orden de exámenes»):
  prellenada con los exámenes del próximo control, botones para agregar exámenes
  frecuentes y firma opcional. Al ver o compartir el PDF queda registrada en el
  historial del paciente («Recetas y órdenes»); si se emite dos veces igual, queda
  una sola vez.
- **Resultados de exámenes**: se registran valores por fecha (hemoglobina, VHS,
  PCR, transaminasas, creatinina, etc.) y se ve su evolución en un gráfico por
  examen, con el último valor y la variación en la ficha.
- **Respaldo en Excel** (Consulta → «Descargar respaldo»): pacientes, citas,
  controles, recetas, resultados, fichas (con cada tipo de antecedente),
  evoluciones y órdenes y certificados emitidos.
- La secretaria no ve recetas, resultados, plantillas ni la firma.

### Portal de pacientes (versión de prueba)

- El paciente crea su cuenta («Soy paciente»: nombres, RUT, teléfono, correo).
- **Buscar médico**: por nombre, con filtros de especialidad, comuna, previsión
  y valor de la consulta. Solo aparecen los médicos que activan «Aparecer en el
  buscador» en *Consulta → Perfil en el buscador*.
- **Pedir hora**: motivo, días y horario que le acomodan, comentario,
  autorización de uso de datos y (opcional) recordatorios por correo.
- **Solicitudes** (médico y secretaria): pestaña con contador. Al aceptar se
  elige la hora exacta (avisa si choca con otra cita); se crea la cita y, si no
  existe, la ficha del paciente (se reconoce por RUT). También se puede rechazar
  con un mensaje. El paciente recibe un correo en ambos casos.
- **Mis horas** (paciente): horas confirmadas, próximo control con sus exámenes,
  solicitudes pendientes e historial.
- **Cuenta unida a la ficha por RUT**: si el médico ya tenía la ficha, la cuenta
  del paciente se une sola cuando coinciden RUT y correo. Si solo coincide el
  RUT, la ficha muestra «Vincular cuenta» y el médico decide (también puede
  desvincular). Con la ficha unida, el paciente ve todas sus horas (aunque las
  agende la consulta) y su próximo control; nunca la ficha clínica ni las notas.
- Toda la app muestra la franja «Versión de prueba» y no se indexa en buscadores.

### Agenda y controles (fase 2)

- **Agenda** con horario por horas (día y, en computador, semana): cada cita se
  dibuja del alto de su duración («13:00 – 14:30») y tocando una hora libre se
  agenda a esa hora. Cada cita tiene fecha, hora, duración, motivo, estado
  (agendada, confirmada, atendida, no asistió, cancelada) y un **color**.
  Si la hora choca con otra cita, avisa y permite agendar igual.
- **Colores**: 8 colores de una paleta validada (se distinguen también con
  daltonismo, en claro y oscuro). En «Consulta» el médico le pone nombre a cada
  uno (ej. azul = Control) y la agenda muestra la leyenda y el nombre en cada cita.
- **Próximo control**: desde la ficha se indica «en 1, 2, 3, 6 meses o 1 año»
  (o una fecha), los exámenes que debe traer y con cuántos días de anticipación
  avisarle por correo (7 por defecto). Cada paciente tiene un solo control activo.
- Al agendar la hora del control, el control toma la fecha exacta. Si la cita se
  marca atendida, el control queda realizado; si se cancela o no asiste, vuelve a
  quedar pendiente para reagendarlo.
- **Controles**: lista de pacientes que deben volver, con los atrasados primero.

### Estadísticas (solo médico)

- Últimos 12 meses: atenciones e inasistencias por mes (gráfico con detalle al
  pasar el cursor o tocar), pacientes nuevos, tasa de inasistencia, controles
  atrasados, confirmaciones de citas por correo, previsión de los pacientes y
  diagnósticos más frecuentes (según la evolución). Se calcula en la base con
  `estadisticas_consulta()`, que respeta los permisos de quien la llama.

### Vistas y apariencia

- La agenda se ve por **día, semana, mes o año**; en Ajustes se elige con cuál abre.
- **Tema claro, oscuro o automático** (sigue al teléfono), guardado en cada dispositivo.

### Recordatorios por correo (fase 4)

- Todos los días a las 12:00 UTC (9:00 en Chile en verano, 8:00 en invierno) Vercel
  llama a `/api/recordatorios`, que envía un correo a cada paciente cuyo control
  cae entre hoy y hoy + «días de aviso», si autorizó recordatorios y tiene correo.
- **Recordatorio de cada cita**: la misma tarea envía un correo el día antes de cada
  hora (agendada o confirmada) a los pacientes que autorizaron recordatorios. Si la
  cita no está confirmada, trae el botón «Confirmar asistencia»: abre
  `/confirmar/<enlace>` (sin iniciar sesión), que muestra la hora y un botón para
  confirmar; abrir el enlace no confirma nada por sí solo (algunos programas de
  correo abren los enlaces para revisarlos). En la base solo queda el hash del
  enlace, que deja de servir si se cambia la hora. La cita queda «Confirmada» en la
  agenda y su detalle dice cuándo confirmó el paciente.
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
| `RESEND_API_KEY` | Llave de Resend para enviar correos (en Vercel quedó como `RESENDS_API_KEY`; el código acepta ambas). |
| `RECORDATORIOS_REMITENTE` | Remitente con dominio verificado en Resend: `recordatorios@agendamed.site`. Sin esto se usa el modo prueba de Resend, que solo entrega al dueño de la cuenta. |
| `NEXT_PUBLIC_SITE_URL` | Dirección pública de la app (`https://www.agendamed.site`), usada en los enlaces de los correos. |

El dominio `agendamed.site` está en Vercel (DNS incluidos). Para Resend tiene los
registros DKIM (`resend._domainkey`), SPF (`send`, `rsend`) y DMARC (`_dmarc`).

### Pacientes y equipo (fase 1)

- **Registro y login.** El médico se registra y se crea su consulta. Invita a su
  secretaria desde «Consulta» (le llega un enlace por WhatsApp o correo); ella se
  registra con «Me invitaron» usando ese correo y entra por el mismo inicio de
  sesión. La app reconoce si es médico o secretaria y muestra lo que corresponde.
- **Pacientes.** Lista con búsqueda por nombre o RUT (sin importar tildes),
  ficha con datos de contacto, previsión y consentimiento para recordatorios.
  El RUT se valida (módulo 11) en la app y en la base de datos.
- **Ficha del paciente** (estilo registro clínico): arriba los datos (RUT, edad,
  previsión, contacto, alergias destacadas). Para el médico, en computador, la
  ficha va a la izquierda y el historial a la derecha (fijo al bajar); en el
  teléfono va todo en una columna con atajos a cada sección.
  - **Antecedentes**: diagnósticos, mórbidos, quirúrgicos, gineco-obstétricos
    (solo si corresponde según el sexo), familiares, laborales, hábitos (tabaco,
    alcohol, drogas) y otros. Una vez registrados quedan siempre a la vista al
    abrir la ficha; «Editar» los cambia en el mismo lugar y se indica cuáles
    faltan.
  - **Anamnesis y evolución** (solo médico): motivo de consulta y anamnesis,
    examen físico, diagnóstico (con sugerencias) e indicaciones. El examen físico
    viene con una **plantilla** que se edita en «Consulta» (por defecto, una de
    reumatología); si no se completa, no se guarda. Al guardar aparece el enlace
    al informe PDF de esa atención.
  - **Documentos** (solo médico): receta, orden de exámenes, certificado
    (asistencia, reposo para estudios, apto para actividad física, en tratamiento
    o texto libre) e informe de la última atención. Usan el formato de la receta
    y la firma opcional.
  - **Historial** en pestañas: consultas previas (cada atención con su informe
    PDF; las notas antiguas de texto libre se siguen mostrando), exámenes
    (resultados con gráfico), recetas y órdenes (recetas, órdenes de exámenes y
    certificados emitidos, con su PDF) y citas.

### Términos de uso y privacidad

- `/terminos` y `/privacidad` (públicas): borradores para la versión de prueba,
  según la Ley 19.628 modificada por la Ley 21.719 y la Ley 20.584. Explican quién
  es responsable de cada dato (el médico de la ficha de sus pacientes; Agenda Med
  de las cuentas), qué se trata, para qué, quién ve qué, proveedores y países
  (Supabase en São Paulo; Vercel y Resend en EE. UU.), seguridad, plazos y derechos.
- Al registrarse hay que aceptarlos (casilla obligatoria). Los pacientes además
  autorizan el uso de los datos de salud que ingresen. Se guarda la versión aceptada
  y la fecha en los datos de la cuenta.
- **Antes del lanzamiento:** completar el responsable (nombre o razón social, RUT,
  domicilio y correo) en `src/lib/legal.ts` y hacer revisar ambos textos por un abogado.

### Seguridad

- **Verificación en dos pasos** (Ajustes): código de 6 dígitos de una app de
  autenticación (Google o Microsoft Authenticator) además de la contraseña. Al
  activarla se muestra un QR y una clave de respaldo para configurar otro
  teléfono. Si un miembro la activó, la base de datos no entrega ningún dato de
  la consulta hasta que ingrese el código (se exige en `mi_consulta_id()` y
  `es_medico()`, en las que se apoyan todas las políticas).
- Si alguien pierde el teléfono y la clave de respaldo, el administrador puede
  borrar su factor en Supabase (Authentication → Users → el usuario → MFA).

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

- **Site URL**: `https://www.agendamed.site`
- **Redirect URLs**: `https://www.agendamed.site/**` (y, mientras existan
  enlaces antiguos, `https://agenda-med.vercel.app/**`)

Sin esto, el enlace del correo de confirmación apunta a `localhost`.

**Correos de confirmación**: el servicio de correo incluido en Supabase solo
envía a los correos del equipo de la organización (otros fallan con
`email_address_not_authorized`). Para que pacientes se registren hay que
configurar un SMTP propio (por ejemplo Resend, en *Authentication → Emails →
SMTP Settings*) o, solo mientras sea versión de prueba, desactivar
*Confirm email* en *Authentication → Sign In / Providers → Email*.
