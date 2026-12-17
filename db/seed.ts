/**
 * Script de datos de demostración.
 * Ejecutar con: npm run db:seed
 *
 * La contraseña de los usuarios demo se toma de la variable de entorno
 * DEMO_PASSWORD (si no está definida, se usa "demo1234" solo para
 * desarrollo local). Así, en el repositorio público nunca queda escrita
 * la contraseña real que se usa en el despliegue en vivo.
 *
 * Crea:
 * - 1 psicóloga demo (psicologa@demo.com)
 * - 3 pacientes demo (paciente@demo.com es el principal)
 * - Turnos pasados y futuros
 * - Pagos pendientes y pagados
 * - Material educativo y actividades asignadas
 * - Historia clínica y ficha médica de ejemplo
 * - Mensajes de WhatsApp (algunos ya "enviados", otros programados)
 */
import bcrypt from "bcryptjs";
import { addDays, addHours, subDays, subHours } from "date-fns";
import { getDb, newId, nowIso } from "../lib/db";
import { createPaymentLink, generateVerificationCode } from "../lib/payments";

async function main() {
  const db = getDb();

  console.log("Limpiando datos existentes...");
  db.exec(`
    DELETE FROM whatsapp_messages;
    DELETE FROM activities;
    DELETE FROM clinical_records;
    DELETE FROM medical_forms;
    DELETE FROM payments;
    DELETE FROM appointments;
    DELETE FROM materials;
    UPDATE users SET obra_social_id = NULL;
    DELETE FROM obras_sociales;
    DELETE FROM users;
  `);

  const demoPassword = process.env.DEMO_PASSWORD || "demo1234";
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  const psicologaId = newId("user_");
  db.prepare(
    `INSERT INTO users (id, email, password_hash, name, phone, role, matricula, cuit, created_at)
     VALUES (?, 'psicologa@demo.com', ?, 'Lic. Martina Gómez', '+5491100000000', 'PSICOLOGO', 'MP 45678', '27-12345678-3', ?)`
  ).run(psicologaId, passwordHash, nowIso());

  console.log("Creando obra social de ejemplo (OSDE)...");
  const osdeId = newId("os_");
  db.prepare(
    `INSERT INTO obras_sociales (id, psicologo_id, nombre, campos, created_at)
     VALUES (?, ?, 'OSDE', ?, ?)`
  ).run(
    osdeId,
    psicologaId,
    JSON.stringify([{ key: "token", label: "Token / código de autorización" }]),
    nowIso()
  );

  const pacientes = [
    { name: "Juan Rodríguez", email: "paciente@demo.com", phone: "+5491122334455" },
    { name: "Lucía Fernández", email: "lucia@demo.com", phone: "+5491122334466" },
    { name: "Martín Suárez", email: "martin@demo.com", phone: "+5491122334477" },
  ];

  const pacienteIds: Record<string, string> = {};
  for (const p of pacientes) {
    const id = newId("user_");
    pacienteIds[p.email] = id;
    db.prepare(
      `INSERT INTO users (id, email, password_hash, name, phone, role, psicologo_id, created_at)
       VALUES (?, ?, ?, ?, ?, 'PACIENTE', ?, ?)`
    ).run(id, p.email, passwordHash, p.name, p.phone, psicologaId, nowIso());
  }

  const juanId = pacienteIds["paciente@demo.com"];
  const luciaId = pacienteIds["lucia@demo.com"];
  const martinId = pacienteIds["martin@demo.com"];

  // Lucía: particular, pero con obra social cargada para que el comprobante
  // le muestre los datos que necesita para pedir el reintegro ella misma.
  db.prepare(
    `UPDATE users SET obra_social_id = ?, obra_social_numero_afiliado = ?, modalidad_cobro = 'PARTICULAR' WHERE id = ?`
  ).run(osdeId, "123456789", luciaId);

  // Martín: factura directo a la obra social (OSDE pide un token por sesión).
  db.prepare(
    `UPDATE users SET obra_social_id = ?, obra_social_numero_afiliado = ?, modalidad_cobro = 'OBRA_SOCIAL_DIRECTO' WHERE id = ?`
  ).run(osdeId, "987654321", martinId);

  console.log("Creando turnos...");
  const appt1 = newId("appt_");
  const start1 = addDays(new Date(), 1);
  start1.setHours(17, 0, 0, 0);
  db.prepare(
    `INSERT INTO appointments (id, psicologo_id, patient_id, start_time, end_time, status, price, created_at)
     VALUES (?, ?, ?, ?, ?, 'PROGRAMADO', 15000, ?)`
  ).run(appt1, psicologaId, juanId, start1.toISOString(), addHours(start1, 1).toISOString(), nowIso());

  const appt2 = newId("appt_");
  const start2 = subDays(new Date(), 3);
  start2.setHours(10, 0, 0, 0);
  db.prepare(
    `INSERT INTO appointments (id, psicologo_id, patient_id, start_time, end_time, status, price, created_at)
     VALUES (?, ?, ?, ?, ?, 'COMPLETADO', 15000, ?)`
  ).run(appt2, psicologaId, juanId, start2.toISOString(), addHours(start2, 1).toISOString(), nowIso());

  // Turno virtual de Lucía: ya pagado, por eso ya tiene el link de videollamada.
  const appt3 = newId("appt_");
  const start3 = new Date();
  start3.setHours(start3.getHours() + 3, 0, 0, 0);
  const jitsiLink = `https://meet.jit.si/psicoagenda-${appt3}`;
  db.prepare(
    `INSERT INTO appointments (id, psicologo_id, patient_id, start_time, end_time, status, price, modality, video_call_url, created_at)
     VALUES (?, ?, ?, ?, ?, 'CONFIRMADO', 15000, 'VIRTUAL', ?, ?)`
  ).run(appt3, psicologaId, luciaId, start3.toISOString(), addHours(start3, 1).toISOString(), jitsiLink, nowIso());

  // Turno presencial de Martín, hoy: ya pagado y con QR listo para probar "Control de ingreso".
  const appt4 = newId("appt_");
  const start4 = new Date();
  start4.setHours(start4.getHours() + 1, 0, 0, 0);
  db.prepare(
    `INSERT INTO appointments (id, psicologo_id, patient_id, start_time, end_time, status, price, modality, created_at)
     VALUES (?, ?, ?, ?, ?, 'CONFIRMADO', 15000, 'PRESENCIAL', ?)`
  ).run(appt4, psicologaId, martinId, start4.toISOString(), addHours(start4, 1).toISOString(), nowIso());

  console.log("Creando pagos...");

  const pay1Id = newId("pay_");
  db.prepare(
    `INSERT INTO payments (id, patient_id, appointment_id, amount, status, due_date, payment_link, created_at)
     VALUES (?, ?, ?, 15000, 'PENDIENTE', ?, ?, ?)`
  ).run(
    pay1Id,
    juanId,
    appt1,
    addDays(new Date(), 2).toISOString(),
    createPaymentLink({ id: pay1Id } as any),
    nowIso()
  );

  db.prepare(
    `INSERT INTO payments (id, patient_id, appointment_id, amount, status, due_date, paid_at, method, created_at)
     VALUES (?, ?, ?, 15000, 'PAGADO', ?, ?, 'transferencia', ?)`
  ).run(newId("pay_"), juanId, appt2, subDays(new Date(), 3).toISOString(), subDays(new Date(), 2).toISOString(), nowIso());

  db.prepare(
    `INSERT INTO payments (id, patient_id, amount, status, due_date, created_at)
     VALUES (?, ?, 15000, 'VENCIDO', ?, ?)`
  ).run(newId("pay_"), luciaId, subDays(new Date(), 2).toISOString(), nowIso());

  // Pago del turno virtual de Lucía: PAGADO (por eso ya tiene el link de arriba).
  db.prepare(
    `INSERT INTO payments (id, patient_id, appointment_id, amount, status, due_date, paid_at, method, created_at)
     VALUES (?, ?, ?, 15000, 'PAGADO', ?, ?, 'whatsapp_link', ?)`
  ).run(newId("pay_"), luciaId, appt3, subDays(new Date(), 1).toISOString(), subHours(new Date(), 2).toISOString(), nowIso());

  // Pago del turno presencial de Martín: PAGADO, con QR listo y SIN check-in todavía
  // (para que puedas probar la pantalla "Control de ingreso" ahora mismo).
  const demoCode = generateVerificationCode();
  const pay4Id = newId("pay_");
  db.prepare(
    `INSERT INTO payments (id, patient_id, appointment_id, amount, status, due_date, paid_at, method, verification_code, obra_social_datos, created_at)
     VALUES (?, ?, ?, 15000, 'PAGADO', ?, ?, 'whatsapp_link', ?, ?, ?)`
  ).run(
    pay4Id,
    martinId,
    appt4,
    subHours(new Date(), 1).toISOString(),
    subHours(new Date(), 1).toISOString(),
    demoCode,
    JSON.stringify({ token: "OSDE-TK-55214" }),
    nowIso()
  );

  console.log("Creando material educativo...");
  const mat1 = newId("mat_");
  db.prepare(
    `INSERT INTO materials (id, psicologo_id, title, description, type, content, created_at)
     VALUES (?, ?, 'Registro de pensamientos (ABC)', 'Técnica cognitivo-conductual básica', 'EJERCICIO', ?, ?)`
  ).run(
    mat1,
    psicologaId,
    "Completá una tabla con: A) situación activante, B) pensamiento/creencia, C) consecuencia emocional. Hacelo cada vez que sientas una emoción intensa durante la semana.",
    nowIso()
  );

  const mat2 = newId("mat_");
  db.prepare(
    `INSERT INTO materials (id, psicologo_id, title, description, type, content, created_at)
     VALUES (?, ?, 'Respiración diafragmática', 'Ejercicio de regulación emocional', 'AUDIO', ?, ?)`
  ).run(
    mat2,
    psicologaId,
    "Practicá 5 minutos de respiración diafragmática antes de dormir: inhalá 4 segundos, sostené 4, exhalá 6.",
    nowIso()
  );

  console.log("Creando actividades asignadas...");
  const act1 = newId("act_");
  db.prepare(
    `INSERT INTO activities (id, patient_id, created_by_id, material_id, title, description, status, assigned_at, due_date)
     VALUES (?, ?, ?, ?, 'Registro de pensamientos de la semana', 'Completar al menos 3 registros antes de la próxima sesión.', 'PENDIENTE', ?, ?)`
  ).run(act1, juanId, psicologaId, mat1, nowIso(), addDays(new Date(), 5).toISOString());

  const act2 = newId("act_");
  db.prepare(
    `INSERT INTO activities (id, patient_id, created_by_id, material_id, title, description, status, assigned_at, patient_response, completed_at)
     VALUES (?, ?, ?, ?, 'Práctica de respiración', 'Hacer el ejercicio todas las noches.', 'COMPLETADA', ?, 'Lo hice 5 de 7 noches, me ayudó a dormir mejor.', ?)`
  ).run(act2, juanId, psicologaId, mat2, subDays(new Date(), 4).toISOString(), subDays(new Date(), 1).toISOString());

  console.log("Creando historia clínica y ficha médica...");
  db.prepare(
    `INSERT INTO clinical_records (id, patient_id, created_by_id, title, content, created_at)
     VALUES (?, ?, ?, 'Primera entrevista', ?, ?)`
  ).run(
    newId("rec_"),
    juanId,
    psicologaId,
    "Paciente consulta por síntomas de ansiedad generalizada en contexto laboral. Refiere dificultades para conciliar el sueño y preocupación excesiva. Se inicia abordaje cognitivo-conductual.",
    subDays(new Date(), 20).toISOString()
  );

  db.prepare(
    `INSERT INTO medical_forms (id, patient_id, birth_date, diagnosis, medications, allergies, emergency_contact, emergency_phone, notes, updated_at)
     VALUES (?, ?, '1990-05-12', 'Trastorno de ansiedad generalizada (a confirmar)', 'Ninguna', 'Ninguna conocida', 'María Rodríguez (madre)', '+5491133344455', 'Deriva de medicina laboral.', ?)`
  ).run(newId("mf_"), juanId, nowIso());

  console.log("Creando mensajes de WhatsApp (demo)...");
  db.prepare(
    `INSERT INTO whatsapp_messages (id, patient_id, type, content, scheduled_for, status, sent_at, created_at, appointment_id)
     VALUES (?, ?, 'CONFIRMACION_TURNO', ?, ?, 'ENVIADO', ?, ?, ?)`
  ).run(
    newId("wa_"),
    juanId,
    `Hola Juan! 👋 Tu turno quedó agendado para mañana a las 17:00. Te vamos a recordar más cerca de la fecha.`,
    subDays(new Date(), 1).toISOString(),
    subDays(new Date(), 1).toISOString(),
    nowIso(),
    appt1
  );

  db.prepare(
    `INSERT INTO whatsapp_messages (id, patient_id, type, content, scheduled_for, status, created_at, appointment_id)
     VALUES (?, ?, 'RECORDATORIO_TURNO', ?, ?, 'PROGRAMADO', ?, ?)`
  ).run(
    newId("wa_"),
    juanId,
    `Hola Juan! Te recordamos tu turno de mañana. Si no podés asistir, avisanos respondiendo este mensaje.`,
    subHours(start1, 24).toISOString(),
    nowIso(),
    appt1
  );

  console.log("✅ Datos de demo creados correctamente.");
  console.log("");
  console.log(`Psicóloga: psicologa@demo.com / ${demoPassword}`);
  console.log(`Pacientes: paciente@demo.com, lucia@demo.com, martin@demo.com / ${demoPassword}`);
  console.log("");
  console.log(`Para probar "Control de ingreso" (psicólogo), usá este código: ${demoCode}`);
  console.log("(o abrí /paciente/comprobante/" + pay4Id + " logueado como martin@demo.com para ver su QR)");
  console.log("");
  console.log("Obras sociales: Martín factura directo a OSDE (ver /psicologo/facturacion).");
  console.log("Lucía es particular pero tiene obra social cargada (ver su comprobante para el reintegro).");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
