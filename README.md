# PsicoAgenda — Agenda SaaS para Psicólogos (prototipo funcional)

Prototipo **funcional y ejecutable** de una agenda SaaS para psicólogos, con:

- 🔐 Login con roles: **Psicólogo/a** y **Paciente**.
- 📅 **Agenda**: turnos, estados (programado/confirmado/completado/cancelado).
- 🧑‍🤝‍🧑 **Perfil de paciente** (lado psicólogo): historia clínica, ficha médica,
  turnos, pagos y actividades asignadas.
- ✅ **Perfil del paciente** (lado paciente): actividades para resolver, material
  educativo asignado, estado de pagos, historial de turnos.
- 📚 **Material educativo**: biblioteca creada por el psicólogo, asignable como
  actividad para hacer en casa.
- 💬 **Automatización de WhatsApp (simulada)**: al crear un turno se programan
  automáticamente recordatorios (24hs y 2hs antes); al crear un pago pendiente
  se programa un recordatorio de cobro; al asignar una actividad/material se
  envía un aviso inmediato. Todo queda registrado en el panel **WhatsApp**.
- 💳 **Pagos con link y control de acceso**: al crear un turno con precio se
  genera el cobro solo y se manda el link de pago por WhatsApp. Cuando el
  paciente confirma el pago:
  - si el turno es **virtual** → recibe el link de la videollamada (Jitsi
    Meet, gratis, sin necesidad de cuenta) recién en ese momento;
  - si es **presencial** → se genera un **comprobante con código QR** en su
    perfil, y el psicólogo tiene una pantalla de **Control de ingreso**
    (`/psicologo/ingreso`) para escanear ese QR con la cámara o escribir el
    código a mano y confirmar que puede entrar. Así nadie accede a la sesión
    (virtual o presencial) sin que el pago esté confirmado.
- 🏥 **Obras sociales**: cada psicólogo arma su propio catálogo de obras
  sociales (`/psicologo/obras-sociales`) con los datos extra que cada una
  pide por sesión (por ejemplo, un token de autorización para OSDE — cada
  obra social puede pedir cosas distintas, vos definís los campos). Por
  paciente se elige si es **particular** (el comprobante ya le muestra los
  datos de matrícula/CUIT del profesional para que pida el reintegro él
  mismo) o si el psicólogo **factura directo a la obra social** (ahí carga
  por sesión el dato que esa obra social pida, y una pantalla de
  **Facturación a obras sociales** (`/psicologo/facturacion`) junta todo
  agrupado por obra social y mes para armar la planilla).

## ⚠️ Qué es real y qué está simulado

Esto es un **prototipo para validar el flujo completo**, no un servicio en producción:

| Función | Estado |
|---|---|
| Agenda, pacientes, historia clínica, ficha médica, actividades, material, pagos | **100% funcional y persistente** (base de datos real SQLite) |
| Login con roles y protección de rutas | **100% funcional** (sesión con cookie firmada) |
| Lógica de automatización (qué mensaje se programa, cuándo, a quién) | **100% funcional** |
| Links de videollamada (Jitsi Meet) | **100% funcional y real** — funcionan de verdad, sin cuenta ni credenciales |
| Código QR del comprobante y Control de ingreso (cámara o código manual) | **100% funcional y real** |
| Catálogo de obras sociales, datos de paciente y planilla de facturación por obra social | **100% funcional y persistente** |
| Envío real del mensaje de WhatsApp | **Simulado** — se registra en la base de datos como "enviado", pero no sale un WhatsApp real a ningún teléfono |
| Cobro de pagos real (tarjeta, Mercado Pago, etc.) | **Simulado** — el link de pago abre una página interna donde el paciente confirma el pago con un botón; no se mueve dinero real |

Dejamos preparados los puntos exactos de integración (ver más abajo) para
conectar WhatsApp y pagos reales sin tener que rehacer nada de la lógica.

## Requisitos

- Node.js 18 o superior.
- No se necesita instalar ninguna base de datos aparte: usa SQLite (un archivo
  local `data/app.db` que se crea solo).

## Instalación y uso

```bash
npm install
npm run build
npm run db:seed    # carga datos de demostración
npm start          # o "npm run dev" para modo desarrollo con recarga
```

Abrí `http://localhost:3000`.

### Usuarios de demostración (creados por `npm run db:seed`)

El script crea una psicóloga y tres pacientes de prueba, cada uno con un
email y una contraseña de demostración. **Como este repositorio es
público, esos datos de acceso no se publican acá** (cualquiera que lea
este README podría usarlos para entrar) — los vas a ver impresos en la
consola cuando corrés `npm run db:seed`, o podés leerlos vos mismo en
`db/seed.ts`, donde se crean.

> ⚠️ **Antes de usar esta app con pacientes reales**: esa contraseña de
> demostración está hardcodeada en `db/seed.ts`, que también es parte de
> este repositorio público. Cambiala ahí (o sacá la carga de usuarios
> demo del flujo de producción) antes de ir a producción — si no, cualquier
> persona que lea el código podría iniciar sesión con esas credenciales en
> la app en vivo.

También podés crear tu propio consultorio desde `/registro` (queda vacío, sin
datos de demo) y cargar pacientes manualmente desde el panel.

### Para probar el flujo de pagos + QR ya mismo

El script de seed deja todo listo para probar sin tener que simular el paso
del tiempo (iniciá sesión con los usuarios de demostración que imprime la
consola al correr `npm run db:seed`):

- La **psicóloga** tiene un paciente con un pago **pendiente**: Pacientes →
  ese paciente → Pagos, o directamente abrí el link que se mandó por
  WhatsApp (lo ves en el panel WhatsApp) para probar el checkout simulado.
- Otro paciente tiene un turno **virtual ya pagado**: su perfil ya muestra
  el link de la videollamada. También tiene obra social (OSDE) cargada
  aunque es particular, así que su comprobante muestra los datos para pedir
  el reintegro.
- Un tercer paciente tiene un turno **presencial ya pagado, sin check-in**:
  la consola de `npm run db:seed` imprime un código de 6 caracteres — entrá
  como psicóloga a **Control de ingreso** (`/psicologo/ingreso`) y escribilo
  (o mostrá el QR de `/paciente/comprobante/...` en otra pestaña/celular y
  escanealo con la cámara) para ver el flujo completo. Ese mismo paciente
  además factura directo a OSDE con un token ya cargado — entrá a
  **Facturación a obras sociales** (`/psicologo/facturacion`) para verlo.

## Estructura del proyecto

```
app/
  login/, registro/              Páginas públicas
  psicologo/                     Panel del psicólogo (protegido por rol)
    dashboard/ agenda/ pacientes/ materiales/ whatsapp/
  paciente/                      Panel del paciente (protegido por rol)
    dashboard/ actividades/ material/ perfil/
lib/
  db.ts            Conexión a SQLite
  auth.ts          Sesión (cookie firmada con JWT), hash de contraseñas
  actions.ts        Todas las mutaciones (Server Actions de Next.js)
  data.ts           Consultas de lectura a la base de datos
  whatsapp.ts       Capa de envío de WhatsApp (ver integración real abajo)
  automations.ts    Qué mensaje se dispara ante cada evento (turno, pago, actividad)
db/
  schema.sql        Esquema de la base de datos
  seed.ts           Script de datos de demostración
middleware.ts        Protección de rutas /psicologo y /paciente por rol
```

## Cómo conectar WhatsApp real

Todo pasa por **una sola función**: `dispatchWhatsAppMessage` en
`lib/whatsapp.ts`. Ahí están comentadas las dos integraciones más comunes:

1. **WhatsApp Cloud API (Meta)** — recomendada si ya tenés o podés verificar
   un número de WhatsApp Business. Necesitás `WHATSAPP_API_URL` y
   `WHATSAPP_TOKEN` (ver `.env`).
2. **Twilio WhatsApp API** — más simple para arrancar rápido con el sandbox
   de pruebas de Twilio.

El resto de la aplicación (agenda, pagos, actividades) **no cambia** al
conectar el proveedor real: todos llaman a esa misma función.

Para que los recordatorios programados (24hs/2hs antes del turno, recordatorio
de pago) se envíen automáticamente sin que nadie apriete un botón, hay que
llamar periódicamente a:

```
POST /api/whatsapp/process
```

(agregar ese endpoint, que internamente llama a `processWhatsAppQueue()` de
`lib/whatsapp.ts`) desde un cron real: Vercel Cron, un cron job de tu
servidor, GitHub Actions programado, etc. En esta demo ese procesamiento se
dispara a mano con el botón "Procesar envíos pendientes" en el panel de
WhatsApp.

## Cómo conectar pagos reales

`lib/payments.ts` ya tiene la función `createPaymentLink(payment)` lista para
reemplazar: hoy devuelve el link interno simulado (`/pagar/[id]`); para
Mercado Pago hay que llamar a su API (`POST /checkout/preferences`) pasando
`external_reference = payment.id` y devolver el `init_point` real que
contesta. El mensaje de WhatsApp con el recordatorio de pago ya usa ese link
automáticamente, así que no hay que tocar nada más ahí.

Falta agregar un endpoint `/api/payments/webhook` que reciba la notificación
de Mercado Pago/Stripe cuando el pago se acredita de verdad, busque el pago
por `external_reference` y llame a la función `onPaymentPaid(payment)` de
`lib/automations.ts` — la misma que hoy dispara la página `/pagar/[id]`
simulada. Esa función ya tiene toda la lógica de "si es virtual mandar el
link de videollamada, si es presencial avisar del comprobante con QR", así
que conectando el webhook el resto del flujo (video, QR, control de ingreso)
sigue funcionando sin cambios.

## Pasar a producción

Este prototipo prioriza que puedas probarlo ya mismo sin instalar nada. Antes
de llevarlo a producción con pacientes reales (datos de salud sensibles), se
recomienda:

1. **Base de datos**: migrar de SQLite a Postgres (Supabase, Neon, RDS, etc.)
   para tener backups, alta disponibilidad y accesos concurrentes robustos.
2. **Hosting**: desplegar en Vercel, Railway o un servidor propio con HTTPS.
3. **Seguridad de datos de salud**: cifrar historia clínica/ficha médica en
   reposo, definir políticas de acceso y retención, y revisar si aplica alguna
   normativa local de protección de datos de salud en tu país.
4. **`JWT_SECRET`**: generar uno largo y aleatorio distinto para producción
   (nunca el valor de ejemplo del `.env`).
5. **WhatsApp y pagos reales**: completar las integraciones descriptas arriba.
6. **Next.js**: este prototipo usa Next 14.2.35 (la versión estable más
   reciente de la serie 14). Antes de producción, evaluar actualizar a una
   versión mayor más nueva y correr `npm audit`.
7. **Multi-psicólogo a escala**: el modelo de datos ya soporta varios
   psicólogos con sus propios pacientes (multi-tenant simple); para un SaaS
   comercial con muchos consultorios conviene sumar planes/facturación propia
   del servicio.

## Próximos pasos sugeridos

- Vista de calendario visual (día/semana) en la Agenda, además de la lista.
- Notificaciones push/email además de WhatsApp.
- Exportar historia clínica a PDF.
- Recordatorio automático de pagos vencidos (no solo al crearlos).
- App o PWA instalable para que el paciente la use desde el celular.
- Endurecer el control de ingreso: hoy valida que el pago esté marcado
  `PAGADO`; se puede sumar que el código solo sirva para el turno del día
  (evitar reusar un comprobante viejo) y vencer el QR pasada la sesión.
