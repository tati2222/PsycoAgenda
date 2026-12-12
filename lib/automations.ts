import { addHours, subHours } from "date-fns";
import { scheduleWhatsAppMessage, sendWhatsAppNow } from "./whatsapp";
import { ensurePaymentLinkAndCode, ensureVideoCallUrl } from "./payments";
import type { AppointmentRow, PaymentRow, ActivityRow } from "./types";
import { getDb } from "./db";

function formatDateTimeEs(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("es-AR", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getPatientName(patientId: string): string {
  const db = getDb();
  const row = db
    .prepare(`SELECT name FROM users WHERE id = ?`)
    .get(patientId) as { name: string } | undefined;
  return row?.name ?? "Paciente";
}

/** Se dispara al crear un turno: programa recordatorios automáticos por WhatsApp. */
export function onAppointmentCreated(appointment: AppointmentRow) {
  const name = getPatientName(appointment.patient_id);
  const when = formatDateTimeEs(appointment.start_time);
  const start = new Date(appointment.start_time);

  // Confirmación inmediata
  void sendWhatsAppNow({
    patientId: appointment.patient_id,
    type: "CONFIRMACION_TURNO",
    appointmentId: appointment.id,
    content: `Hola ${name}! 👋 Tu turno quedó agendado para el ${when}. Te vamos a recordar más cerca de la fecha.`,
  });

  // Recordatorio 24hs antes (si la fecha lo permite)
  const reminder24h = subHours(start, 24);
  if (reminder24h.getTime() > Date.now()) {
    scheduleWhatsAppMessage({
      patientId: appointment.patient_id,
      type: "RECORDATORIO_TURNO",
      appointmentId: appointment.id,
      scheduledFor: reminder24h,
      content: `Hola ${name}! Te recordamos tu turno de mañana ${when}. Si no podés asistir, avisanos respondiendo este mensaje.`,
    });
  }

  // Recordatorio 2hs antes
  const reminder2h = subHours(start, 2);
  if (reminder2h.getTime() > Date.now()) {
    scheduleWhatsAppMessage({
      patientId: appointment.patient_id,
      type: "RECORDATORIO_TURNO",
      appointmentId: appointment.id,
      scheduledFor: reminder2h,
      content: `Hola ${name}! Tu turno es hoy a las ${start.toLocaleTimeString(
        "es-AR",
        { hour: "2-digit", minute: "2-digit" }
      )}. ¡Te esperamos!`,
    });
  }
}

/**
 * Se dispara al crear un pago pendiente: genera el link de pago (+ código de
 * verificación para el QR) y programa el recordatorio de cobro, que ya
 * incluye ese link. Si el pago está vinculado a un turno próximo, además
 * manda un aviso inmediato con el link para que el paciente pueda pagar ya.
 */
export function onPaymentCreated(payment: PaymentRow) {
  const name = getPatientName(payment.patient_id);
  const due = new Date(payment.due_date);
  const formattedAmount = payment.amount.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
  });

  const withLink = ensurePaymentLinkAndCode(payment);

  const reminderTime =
    due.getTime() > Date.now() ? subHours(due, 24) : addHours(new Date(), 1);

  scheduleWhatsAppMessage({
    patientId: payment.patient_id,
    type: "RECORDATORIO_PAGO",
    paymentId: payment.id,
    scheduledFor: reminderTime,
    content: `Hola ${name}! Te recordamos que tenés un pago pendiente de ${formattedAmount} con vencimiento ${due.toLocaleDateString(
      "es-AR"
    )}. Pagá acá: ${withLink.payment_link}`,
  });

  // Aviso inmediato con el link, para no depender solo del recordatorio programado.
  void sendWhatsAppNow({
    patientId: payment.patient_id,
    type: "RECORDATORIO_PAGO",
    paymentId: payment.id,
    content: `Hola ${name}! Te dejamos el link para abonar tu sesión (${formattedAmount}): ${withLink.payment_link}`,
  });
}

/**
 * Se dispara cuando un pago se confirma (manual o vía el checkout simulado).
 * Si el turno asociado es virtual, manda el link de videollamada. Si es
 * presencial (o no hay turno asociado), avisa que ya puede ver/mostrar su
 * comprobante con QR en el consultorio.
 */
export function onPaymentPaid(payment: PaymentRow) {
  const db = getDb();
  const name = getPatientName(payment.patient_id);

  const appointment = payment.appointment_id
    ? (db
        .prepare(`SELECT * FROM appointments WHERE id = ?`)
        .get(payment.appointment_id) as AppointmentRow | undefined)
    : undefined;

  if (appointment && appointment.modality === "VIRTUAL") {
    const videoUrl = ensureVideoCallUrl(appointment.id, appointment.video_call_url);
    if (videoUrl !== appointment.video_call_url) {
      db.prepare(`UPDATE appointments SET video_call_url = ? WHERE id = ?`).run(
        videoUrl,
        appointment.id
      );
    }
    void sendWhatsAppNow({
      patientId: payment.patient_id,
      type: "CONFIRMACION_TURNO",
      paymentId: payment.id,
      appointmentId: appointment.id,
      content: `¡Pago confirmado, ${name}! Acá está el link para tu sesión por videollamada: ${videoUrl}`,
    });
  } else {
    void sendWhatsAppNow({
      patientId: payment.patient_id,
      type: "CONFIRMACION_TURNO",
      paymentId: payment.id,
      appointmentId: appointment?.id ?? null,
      content: `¡Pago confirmado, ${name}! Ya tenés tu comprobante con código QR disponible en tu perfil — mostralo en recepción para ingresar a tu sesión.`,
    });
  }
}

/** Se dispara cuando el psicólogo asigna una actividad o material: aviso inmediato. */
export function onActivityAssigned(
  activity: ActivityRow,
  materialTitle?: string | null
) {
  const name = getPatientName(activity.patient_id);
  const extra = materialTitle
    ? ` Incluye el material "${materialTitle}" para que lo revises.`
    : "";

  void sendWhatsAppNow({
    patientId: activity.patient_id,
    type: materialTitle ? "ENVIO_MATERIAL" : "ENVIO_ACTIVIDAD",
    activityId: activity.id,
    content: `Hola ${name}! Te asignamos una nueva actividad: "${activity.title}".${extra} La vas a encontrar en tu perfil para resolverla cuando puedas.`,
  });
}
