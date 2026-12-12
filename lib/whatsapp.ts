import { getDb, newId, nowIso } from "./db";
import type { TipoMensajeWhatsApp, WhatsAppMessageRow } from "./types";

/**
 * Capa de integración con WhatsApp.
 *
 * MODO ACTUAL: simulado. Cada "envío" se registra en la tabla whatsapp_messages
 * con status ENVIADO y se puede ver en el panel /psicologo/whatsapp. Ningún
 * mensaje sale realmente a un teléfono.
 *
 * PARA CONECTAR WHATSAPP REAL (dos caminos típicos):
 *
 * 1) WhatsApp Business Cloud API (Meta) - recomendado para volumen/costos bajos:
 *    - Crear app en https://developers.facebook.com/, producto "WhatsApp".
 *    - Guardar WHATSAPP_API_URL (https://graph.facebook.com/v20.0/<PHONE_NUMBER_ID>/messages)
 *      y WHATSAPP_TOKEN (token permanente del system user) en .env.
 *    - Reemplazar la función `dispatchWhatsAppMessage` de abajo por un fetch POST
 *      a esa URL con el payload de plantilla aprobada por Meta.
 *
 * 2) Twilio WhatsApp API - más simple de integrar, bueno para empezar rápido:
 *    - Crear cuenta en https://www.twilio.com/whatsapp, habilitar el sandbox o
 *      un número de WhatsApp aprobado.
 *    - Guardar TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN y TWILIO_WHATSAPP_FROM.
 *    - Reemplazar `dispatchWhatsAppMessage` por una llamada al cliente de Twilio.
 *
 * En ambos casos, esta función es el ÚNICO lugar que hay que tocar: el resto
 * de la app (automatizaciones, cola de envíos) no cambia.
 */
async function dispatchWhatsAppMessage(params: {
  toPhone: string | null;
  content: string;
}): Promise<{ ok: boolean; providerId?: string; error?: string }> {
  // --- INTEGRACIÓN REAL AQUÍ (ver documentación arriba) ---
  // Ejemplo (WhatsApp Cloud API), comentado para no requerir credenciales:
  //
  // const res = await fetch(process.env.WHATSAPP_API_URL!, {
  //   method: "POST",
  //   headers: {
  //     Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
  //     "Content-Type": "application/json",
  //   },
  //   body: JSON.stringify({
  //     messaging_product: "whatsapp",
  //     to: params.toPhone,
  //     type: "text",
  //     text: { body: params.content },
  //   }),
  // });
  // if (!res.ok) return { ok: false, error: await res.text() };
  // const data = await res.json();
  // return { ok: true, providerId: data.messages?.[0]?.id };

  // --- MODO SIMULADO (actual) ---
  if (!params.toPhone) {
    return { ok: false, error: "El paciente no tiene teléfono cargado." };
  }
  return { ok: true, providerId: `SIMULADO-${newId()}` };
}

export function scheduleWhatsAppMessage(input: {
  patientId: string;
  type: TipoMensajeWhatsApp;
  content: string;
  scheduledFor: Date;
  appointmentId?: string | null;
  paymentId?: string | null;
  activityId?: string | null;
}): WhatsAppMessageRow {
  const db = getDb();
  const id = newId("wa_");
  db.prepare(
    `INSERT INTO whatsapp_messages
      (id, patient_id, type, content, scheduled_for, status, created_at, appointment_id, payment_id, activity_id)
     VALUES (@id, @patientId, @type, @content, @scheduledFor, 'PROGRAMADO', @createdAt, @appointmentId, @paymentId, @activityId)`
  ).run({
    id,
    patientId: input.patientId,
    type: input.type,
    content: input.content,
    scheduledFor: input.scheduledFor.toISOString(),
    createdAt: nowIso(),
    appointmentId: input.appointmentId ?? null,
    paymentId: input.paymentId ?? null,
    activityId: input.activityId ?? null,
  });
  return db
    .prepare(`SELECT * FROM whatsapp_messages WHERE id = ?`)
    .get(id) as WhatsAppMessageRow;
}

/** Envía inmediatamente (usado para notificaciones instantáneas: nueva tarea, nuevo material). */
export async function sendWhatsAppNow(input: {
  patientId: string;
  type: TipoMensajeWhatsApp;
  content: string;
  appointmentId?: string | null;
  paymentId?: string | null;
  activityId?: string | null;
}): Promise<WhatsAppMessageRow> {
  const db = getDb();
  const id = newId("wa_");
  const patient = db
    .prepare(`SELECT phone FROM users WHERE id = ?`)
    .get(input.patientId) as { phone: string | null } | undefined;

  const result = await dispatchWhatsAppMessage({
    toPhone: patient?.phone ?? null,
    content: input.content,
  });

  const now = nowIso();
  db.prepare(
    `INSERT INTO whatsapp_messages
      (id, patient_id, type, content, scheduled_for, status, sent_at, created_at, appointment_id, payment_id, activity_id)
     VALUES (@id, @patientId, @type, @content, @scheduledFor, @status, @sentAt, @createdAt, @appointmentId, @paymentId, @activityId)`
  ).run({
    id,
    patientId: input.patientId,
    type: input.type,
    content: input.content,
    scheduledFor: now,
    status: result.ok ? "ENVIADO" : "FALLIDO",
    sentAt: result.ok ? now : null,
    createdAt: now,
    appointmentId: input.appointmentId ?? null,
    paymentId: input.paymentId ?? null,
    activityId: input.activityId ?? null,
  });

  return db
    .prepare(`SELECT * FROM whatsapp_messages WHERE id = ?`)
    .get(id) as WhatsAppMessageRow;
}

/**
 * Procesa la cola de mensajes programados cuyo horario ya llegó.
 * En producción esto lo dispara un cron real (Vercel Cron, GitHub Actions, etc.)
 * llamando a POST /api/whatsapp/process cada 5-15 minutos.
 * En esta demo, se dispara manualmente con el botón "Procesar envíos pendientes".
 */
export async function processWhatsAppQueue(): Promise<{
  processed: number;
  sent: number;
  failed: number;
}> {
  const db = getDb();
  const due = db
    .prepare(
      `SELECT * FROM whatsapp_messages WHERE status = 'PROGRAMADO' AND scheduled_for <= ?`
    )
    .all(nowIso()) as WhatsAppMessageRow[];

  let sent = 0;
  let failed = 0;

  for (const msg of due) {
    const patient = db
      .prepare(`SELECT phone FROM users WHERE id = ?`)
      .get(msg.patient_id) as { phone: string | null } | undefined;

    const result = await dispatchWhatsAppMessage({
      toPhone: patient?.phone ?? null,
      content: msg.content,
    });

    db.prepare(
      `UPDATE whatsapp_messages SET status = ?, sent_at = ? WHERE id = ?`
    ).run(result.ok ? "ENVIADO" : "FALLIDO", nowIso(), msg.id);

    if (result.ok) sent++;
    else failed++;
  }

  return { processed: due.length, sent, failed };
}
