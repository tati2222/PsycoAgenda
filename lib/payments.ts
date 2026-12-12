import { getDb, newId } from "./db";
import type { PaymentRow } from "./types";

/**
 * Capa de pagos.
 *
 * MODO ACTUAL: simulado. El "link de pago" que se manda por WhatsApp apunta
 * a una página interna (/pagar/[id]) donde el paciente confirma el pago con
 * un botón. No se mueve dinero real.
 *
 * PARA CONECTAR UN COBRO REAL (Mercado Pago, recomendado en Argentina):
 *
 * 1) Crear una cuenta de Mercado Pago y obtener el Access Token
 *    (MERCADOPAGO_ACCESS_TOKEN en .env).
 * 2) Reemplazar `createPaymentLink` de abajo por una llamada a la API de
 *    Mercado Pago (POST /checkout/preferences) pasando el monto y una
 *    "external_reference" = payment.id. La respuesta trae un `init_point`
 *    (la URL real de pago): ese es el link que hay que mandar por WhatsApp
 *    en lugar del simulado.
 * 3) Agregar un endpoint /api/payments/webhook que reciba la notificación de
 *    Mercado Pago cuando el pago se acredita, busque el pago por
 *    external_reference y llame a la misma función `confirmPayment` que ya
 *    usa la página simulada /pagar/[id]. Así el resto de la lógica
 *    (automatizaciones de WhatsApp, videollamada, comprobante con QR) no
 *    cambia en absoluto.
 *
 * Alternativa: Stripe Checkout Sessions (STRIPE_SECRET_KEY), con el mismo
 * esquema: crear una sesión de pago → link real → webhook → confirmPayment.
 */

export function createPaymentLink(payment: PaymentRow): string {
  // --- INTEGRACIÓN REAL AQUÍ (ver documentación arriba) ---
  // const preference = await mercadopago.preferences.create({
  //   items: [{ title: "Sesión de psicoterapia", unit_price: payment.amount, quantity: 1 }],
  //   external_reference: payment.id,
  // });
  // return preference.body.init_point;

  // --- MODO SIMULADO (actual): página interna de confirmación ---
  const base = process.env.NEXT_PUBLIC_APP_URL || "";
  return `${base}/pagar/${payment.id}`;
}

/** Genera un código corto y legible para validar el pago (QR / control de ingreso). */
export function generateVerificationCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O/1/I para evitar confusiones
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Link de videollamada. Si el psicólogo no cargó uno propio (Zoom/Meet),
 * se genera automáticamente una sala de Jitsi Meet: es gratuita, no
 * requiere cuenta ni credenciales y funciona de verdad.
 */
export function ensureVideoCallUrl(appointmentId: string, existing?: string | null): string {
  if (existing && existing.trim()) return existing.trim();
  return `https://meet.jit.si/psicoagenda-${appointmentId}`;
}

export function getPaymentById(paymentId: string): PaymentRow | undefined {
  return getDb()
    .prepare(`SELECT * FROM payments WHERE id = ?`)
    .get(paymentId) as PaymentRow | undefined;
}

export function getPaymentByVerificationCode(
  code: string
): (PaymentRow & { patient_name: string }) | undefined {
  return getDb()
    .prepare(
      `SELECT p.*, u.name as patient_name FROM payments p
       JOIN users u ON u.id = p.patient_id
       WHERE p.verification_code = ?`
    )
    .get(code.trim().toUpperCase()) as
    | (PaymentRow & { patient_name: string })
    | undefined;
}

export function markCheckedIn(paymentId: string): void {
  getDb()
    .prepare(
      `UPDATE payments SET checked_in = 1, checked_in_at = datetime('now') WHERE id = ?`
    )
    .run(paymentId);
}

export function ensurePaymentLinkAndCode(payment: PaymentRow): PaymentRow {
  const db = getDb();
  let link = payment.payment_link;
  let code = payment.verification_code;

  if (!link) link = createPaymentLink(payment);
  if (!code) {
    // Reintentar si por azar colisiona con un código ya existente (muy improbable).
    do {
      code = generateVerificationCode();
    } while (
      db.prepare(`SELECT 1 FROM payments WHERE verification_code = ?`).get(code)
    );
  }

  db.prepare(
    `UPDATE payments SET payment_link = ?, verification_code = ? WHERE id = ?`
  ).run(link, code, payment.id);

  return db.prepare(`SELECT * FROM payments WHERE id = ?`).get(payment.id) as PaymentRow;
}
