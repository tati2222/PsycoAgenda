"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, newId, nowIso } from "./db";
import {
  createSession,
  destroySession,
  getSession,
  hashPassword,
  verifyPassword,
} from "./auth";
import { getUserByEmail, getUserById } from "./data";
import { slugifyKey, parseCampos } from "./obraSocial";
import {
  onActivityAssigned,
  onAppointmentCreated,
  onPaymentCreated,
  onPaymentPaid,
} from "./automations";
import { processWhatsAppQueue as processQueue } from "./whatsapp";
import {
  getPaymentById,
  getPaymentByVerificationCode,
  markCheckedIn,
} from "./payments";
import type {
  ActivityRow,
  AppointmentRow,
  MaterialRow,
  Modalidad,
  ModalidadCobro,
  PaymentRow,
} from "./types";

function requireSession() {
  return getSession();
}

async function requireRole(role: "PSICOLOGO" | "PACIENTE") {
  const session = await getSession();
  if (!session || session.role !== role) {
    redirect("/login");
  }
  return session!;
}

// ---------- AUTH ----------

export async function loginAction(formData: FormData) {
  // El celular suele poner la primera letra en mayúscula o agregar un
  // espacio al final: normalizamos para que igual coincida.
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  const user = getUserByEmail(email);
  if (!user) {
    return { error: "Email o contraseña incorrectos." };
  }
  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    return { error: "Email o contraseña incorrectos." };
  }

  await createSession({ userId: user.id, role: user.role, name: user.name });

  redirect(user.role === "PSICOLOGO" ? "/psicologo/dashboard" : "/paciente/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function registerPsicologoAction(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") || "");
  const phone = String(formData.get("phone") || "").trim() || null;

  if (!name || !email || password.length < 6) {
    return {
      error: "Completá nombre, email y una contraseña de al menos 6 caracteres.",
    };
  }
  if (getUserByEmail(email)) {
    return { error: "Ya existe una cuenta con ese email." };
  }

  const db = getDb();
  const id = newId("user_");
  const passwordHash = await hashPassword(password);
  db.prepare(
    `INSERT INTO users (id, email, password_hash, name, phone, role, created_at)
     VALUES (?, ?, ?, ?, ?, 'PSICOLOGO', ?)`
  ).run(id, email, passwordHash, name, phone, nowIso());

  await createSession({ userId: id, role: "PSICOLOGO", name });
  redirect("/psicologo/dashboard");
}

// ---------- PACIENTES ----------

export async function createPatientAction(formData: FormData) {
  const session = await requireRole("PSICOLOGO");

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const phone = String(formData.get("phone") || "").trim() || null;
  const password = String(formData.get("password") || "") || "paciente123";

  if (!name || !email) {
    return { error: "Nombre y email son obligatorios." };
  }
  if (getUserByEmail(email)) {
    return { error: "Ya existe una cuenta con ese email." };
  }

  const db = getDb();
  const id = newId("user_");
  const passwordHash = await hashPassword(password);
  db.prepare(
    `INSERT INTO users (id, email, password_hash, name, phone, role, psicologo_id, created_at)
     VALUES (?, ?, ?, ?, ?, 'PACIENTE', ?, ?)`
  ).run(id, email, passwordHash, name, phone, session.userId, nowIso());

  revalidatePath("/psicologo/pacientes");
  return { success: true, tempPassword: password };
}

// ---------- TURNOS / AGENDA ----------

export async function createAppointmentAction(formData: FormData) {
  const session = await requireRole("PSICOLOGO");

  const patientId = String(formData.get("patientId") || "");
  const date = String(formData.get("date") || "");
  const time = String(formData.get("time") || "");
  const durationMin = Number(formData.get("durationMin") || 50);
  const price = formData.get("price")
    ? Number(formData.get("price"))
    : null;
  const notes = String(formData.get("notes") || "").trim() || null;
  const modality = (String(formData.get("modality") || "PRESENCIAL") ===
  "VIRTUAL"
    ? "VIRTUAL"
    : "PRESENCIAL") as Modalidad;
  const videoCallUrl = String(formData.get("videoCallUrl") || "").trim() || null;

  if (!patientId || !date || !time) {
    return { error: "Faltan datos del turno." };
  }

  // La fecha y hora que carga la psicóloga son hora de Argentina (UTC-3, sin
  // horario de verano). Sin el "-03:00", el servidor (que corre en UTC) la
  // guardaría corrida 3 horas.
  const start = new Date(`${date}T${time}:00-03:00`);
  const end = new Date(start.getTime() + durationMin * 60000);

  const db = getDb();
  const id = newId("appt_");
  db.prepare(
    `INSERT INTO appointments
      (id, psicologo_id, patient_id, start_time, end_time, status, notes, price, modality, video_call_url, created_at)
     VALUES (?, ?, ?, ?, ?, 'PROGRAMADO', ?, ?, ?, ?, ?)`
  ).run(
    id,
    session.userId,
    patientId,
    start.toISOString(),
    end.toISOString(),
    notes,
    price,
    modality,
    videoCallUrl,
    nowIso()
  );

  const appointment = db
    .prepare(`SELECT * FROM appointments WHERE id = ?`)
    .get(id) as AppointmentRow;

  onAppointmentCreated(appointment);

  // Si se cargó un precio, el cobro se crea solo: recordatorio + link de pago
  // se mandan automáticamente, sin que el psicólogo tenga que hacer un paso aparte.
  if (price && price > 0) {
    const paymentId = newId("pay_");
    db.prepare(
      `INSERT INTO payments (id, patient_id, appointment_id, amount, status, due_date, created_at)
       VALUES (?, ?, ?, ?, 'PENDIENTE', ?, ?)`
    ).run(paymentId, patientId, id, price, start.toISOString(), nowIso());

    const payment = db
      .prepare(`SELECT * FROM payments WHERE id = ?`)
      .get(paymentId) as PaymentRow;
    onPaymentCreated(payment);
  }

  revalidatePath("/psicologo/agenda");
  revalidatePath("/psicologo/dashboard");
  revalidatePath("/psicologo/whatsapp");
  revalidatePath("/psicologo/pacientes");
  return { success: true };
}

export async function updateAppointmentStatusAction(
  appointmentId: string,
  status: AppointmentRow["status"]
) {
  await requireRole("PSICOLOGO");
  getDb()
    .prepare(`UPDATE appointments SET status = ? WHERE id = ?`)
    .run(status, appointmentId);
  revalidatePath("/psicologo/agenda");
  revalidatePath("/psicologo/dashboard");
}

// ---------- PAGOS ----------

export async function createPaymentAction(formData: FormData) {
  const session = await requireRole("PSICOLOGO");

  const patientId = String(formData.get("patientId") || "");
  const amount = Number(formData.get("amount") || 0);
  const dueDate = String(formData.get("dueDate") || "");
  const appointmentId = String(formData.get("appointmentId") || "") || null;

  if (!patientId || !amount || !dueDate) {
    return { error: "Completá paciente, monto y fecha de vencimiento." };
  }

  // Si el paciente factura directo a una obra social, el formulario manda
  // un campo por cada "campo" que esa obra social tiene configurado
  // (ej: "campo_token"). Los juntamos en un JSON para guardar en el pago.
  const patient = getUserById(patientId);
  let obraSocialDatos: string | null = null;
  if (patient?.modalidad_cobro === "OBRA_SOCIAL_DIRECTO" && patient.obra_social_id) {
    const obraSocial = getDb()
      .prepare(`SELECT campos FROM obras_sociales WHERE id = ?`)
      .get(patient.obra_social_id) as { campos: string } | undefined;
    const campos = parseCampos(obraSocial?.campos);
    const datos: Record<string, string> = {};
    for (const campo of campos) {
      const value = String(formData.get(`campo_${campo.key}`) || "").trim();
      if (value) datos[campo.key] = value;
    }
    if (Object.keys(datos).length > 0) obraSocialDatos = JSON.stringify(datos);
  }

  const db = getDb();
  const id = newId("pay_");
  db.prepare(
    `INSERT INTO payments (id, patient_id, appointment_id, amount, status, due_date, obra_social_datos, created_at)
     VALUES (?, ?, ?, ?, 'PENDIENTE', ?, ?, ?)`
  ).run(
    id,
    patientId,
    appointmentId,
    amount,
    new Date(dueDate).toISOString(),
    obraSocialDatos,
    nowIso()
  );

  const payment = db.prepare(`SELECT * FROM payments WHERE id = ?`).get(id) as PaymentRow;
  onPaymentCreated(payment);

  revalidatePath("/psicologo/pacientes");
  revalidatePath("/psicologo/dashboard");
  revalidatePath("/psicologo/whatsapp");
  revalidatePath("/psicologo/facturacion");
  return { success: true };
}

export async function updatePaymentObraSocialDatosAction(
  paymentId: string,
  datos: Record<string, string>
) {
  await requireRole("PSICOLOGO");
  getDb()
    .prepare(`UPDATE payments SET obra_social_datos = ? WHERE id = ?`)
    .run(JSON.stringify(datos), paymentId);
  revalidatePath("/psicologo/facturacion");
  return { success: true };
}

export async function markPaymentPaidAction(paymentId: string) {
  await requireRole("PSICOLOGO");
  const db = getDb();
  db.prepare(
    `UPDATE payments SET status = 'PAGADO', paid_at = ?, method = 'manual' WHERE id = ?`
  ).run(nowIso(), paymentId);

  const payment = getPaymentById(paymentId);
  if (payment) onPaymentPaid(payment);

  revalidatePath("/psicologo/pacientes");
  revalidatePath("/psicologo/dashboard");
  revalidatePath("/psicologo/whatsapp");
  revalidatePath("/paciente/perfil");
}

/**
 * Confirmación de pago desde la página de checkout simulada (/pagar/[id]).
 * En producción, este mismo efecto lo dispara el webhook real de Mercado
 * Pago/Stripe (ver lib/payments.ts) en lugar de un click del paciente.
 */
export async function confirmPaymentAction(paymentId: string) {
  const session = await requireRole("PACIENTE");
  const payment = getPaymentById(paymentId);

  if (!payment || payment.patient_id !== session.userId) {
    return { error: "No autorizado." };
  }
  if (payment.status !== "PAGADO") {
    getDb()
      .prepare(
        `UPDATE payments SET status = 'PAGADO', paid_at = ?, method = 'whatsapp_link' WHERE id = ?`
      )
      .run(nowIso(), paymentId);

    const updated = getPaymentById(paymentId)!;
    onPaymentPaid(updated);
  }

  revalidatePath("/paciente/perfil");
  revalidatePath("/paciente/dashboard");
  revalidatePath(`/pagar/${paymentId}`);
  revalidatePath("/psicologo/whatsapp");

  const finalPayment = getPaymentById(paymentId)!;
  const appointment = finalPayment.appointment_id
    ? (getDb()
        .prepare(`SELECT * FROM appointments WHERE id = ?`)
        .get(finalPayment.appointment_id) as AppointmentRow | undefined)
    : undefined;

  return {
    success: true,
    verificationCode: finalPayment.verification_code,
    modality: appointment?.modality ?? null,
    videoCallUrl: appointment?.video_call_url ?? null,
  };
}

// ---------- CONTROL DE INGRESO (QR) ----------

export async function lookupPaymentByCodeAction(code: string) {
  await requireRole("PSICOLOGO");
  if (!code || !code.trim()) {
    return { error: "Ingresá o escaneá un código." };
  }
  const payment = getPaymentByVerificationCode(code);
  if (!payment) {
    return { error: "No se encontró ningún comprobante con ese código." };
  }

  const appointment = payment.appointment_id
    ? (getDb()
        .prepare(`SELECT * FROM appointments WHERE id = ?`)
        .get(payment.appointment_id) as AppointmentRow | undefined)
    : undefined;

  return {
    success: true,
    payment: {
      id: payment.id,
      patientName: payment.patient_name,
      amount: payment.amount,
      status: payment.status,
      checkedIn: !!payment.checked_in,
      checkedInAt: payment.checked_in_at,
      appointmentTime: appointment?.start_time ?? null,
    },
  };
}

export async function checkInPaymentAction(paymentId: string) {
  await requireRole("PSICOLOGO");
  const payment = getPaymentById(paymentId);
  if (!payment) return { error: "Comprobante no encontrado." };
  if (payment.status !== "PAGADO") {
    return { error: "Este pago todavía no está confirmado: no corresponde dejar ingresar." };
  }
  markCheckedIn(paymentId);
  revalidatePath("/psicologo/ingreso");
  return { success: true };
}

// ---------- MATERIAL EDUCATIVO ----------

export async function createMaterialAction(formData: FormData) {
  const session = await requireRole("PSICOLOGO");

  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim() || null;
  const type = String(formData.get("type") || "ARTICULO") as MaterialRow["type"];
  const content = String(formData.get("content") || "").trim();

  if (!title || !content) {
    return { error: "Completá título y contenido del material." };
  }

  const db = getDb();
  const id = newId("mat_");
  db.prepare(
    `INSERT INTO materials (id, psicologo_id, title, description, type, content, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, session.userId, title, description, type, content, nowIso());

  revalidatePath("/psicologo/materiales");
  return { success: true };
}

// ---------- ACTIVIDADES / TAREAS ----------

export async function assignActivityAction(formData: FormData) {
  const session = await requireRole("PSICOLOGO");

  const patientId = String(formData.get("patientId") || "");
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim() || null;
  const materialId = String(formData.get("materialId") || "") || null;
  const dueDateRaw = String(formData.get("dueDate") || "");
  const dueDate = dueDateRaw ? new Date(dueDateRaw).toISOString() : null;

  if (!patientId || !title) {
    return { error: "Completá paciente y título de la actividad." };
  }

  const db = getDb();
  const id = newId("act_");
  db.prepare(
    `INSERT INTO activities
      (id, patient_id, created_by_id, material_id, title, description, status, assigned_at, due_date)
     VALUES (?, ?, ?, ?, ?, ?, 'PENDIENTE', ?, ?)`
  ).run(id, patientId, session.userId, materialId, title, description, nowIso(), dueDate);

  const activity = db.prepare(`SELECT * FROM activities WHERE id = ?`).get(id) as ActivityRow;

  let materialTitle: string | null = null;
  if (materialId) {
    const mat = db.prepare(`SELECT title FROM materials WHERE id = ?`).get(materialId) as
      | { title: string }
      | undefined;
    materialTitle = mat?.title ?? null;
  }

  onActivityAssigned(activity, materialTitle);

  revalidatePath("/psicologo/pacientes");
  revalidatePath("/psicologo/whatsapp");
  revalidatePath("/paciente/actividades");
  return { success: true };
}

export async function updateActivityStatusAction(
  activityId: string,
  status: ActivityRow["status"],
  response?: string
) {
  const session = await requireRole("PACIENTE");

  const activity = getDb()
    .prepare(`SELECT * FROM activities WHERE id = ?`)
    .get(activityId) as ActivityRow | undefined;
  if (!activity || activity.patient_id !== session.userId) {
    return { error: "No autorizado." };
  }

  getDb()
    .prepare(
      `UPDATE activities SET status = ?, patient_response = COALESCE(?, patient_response), completed_at = ?
       WHERE id = ?`
    )
    .run(
      status,
      response ?? null,
      status === "COMPLETADA" ? nowIso() : null,
      activityId
    );

  revalidatePath("/paciente/actividades");
  revalidatePath("/paciente/dashboard");
  return { success: true };
}

// ---------- HISTORIA CLÍNICA / FICHA MÉDICA ----------

export async function addClinicalRecordAction(formData: FormData) {
  const session = await requireRole("PSICOLOGO");

  const patientId = String(formData.get("patientId") || "");
  const title = String(formData.get("title") || "").trim();
  const content = String(formData.get("content") || "").trim();

  if (!patientId || !title || !content) {
    return { error: "Completá todos los campos de la nota clínica." };
  }

  const db = getDb();
  const id = newId("rec_");
  db.prepare(
    `INSERT INTO clinical_records (id, patient_id, created_by_id, title, content, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, patientId, session.userId, title, content, nowIso());

  revalidatePath("/psicologo/pacientes");
  return { success: true };
}

export async function upsertMedicalFormAction(formData: FormData) {
  await requireRole("PSICOLOGO");

  const patientId = String(formData.get("patientId") || "");
  const birthDate = String(formData.get("birthDate") || "") || null;
  const diagnosis = String(formData.get("diagnosis") || "").trim() || null;
  const medications = String(formData.get("medications") || "").trim() || null;
  const allergies = String(formData.get("allergies") || "").trim() || null;
  const emergencyContact = String(formData.get("emergencyContact") || "").trim() || null;
  const emergencyPhone = String(formData.get("emergencyPhone") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;

  if (!patientId) return { error: "Falta el paciente." };

  const db = getDb();
  const existing = db
    .prepare(`SELECT id FROM medical_forms WHERE patient_id = ?`)
    .get(patientId) as { id: string } | undefined;

  if (existing) {
    db.prepare(
      `UPDATE medical_forms SET birth_date=?, diagnosis=?, medications=?, allergies=?,
        emergency_contact=?, emergency_phone=?, notes=?, updated_at=? WHERE patient_id=?`
    ).run(
      birthDate,
      diagnosis,
      medications,
      allergies,
      emergencyContact,
      emergencyPhone,
      notes,
      nowIso(),
      patientId
    );
  } else {
    db.prepare(
      `INSERT INTO medical_forms
        (id, patient_id, birth_date, diagnosis, medications, allergies, emergency_contact, emergency_phone, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newId("mf_"),
      patientId,
      birthDate,
      diagnosis,
      medications,
      allergies,
      emergencyContact,
      emergencyPhone,
      notes,
      nowIso()
    );
  }

  revalidatePath("/psicologo/pacientes");
  return { success: true };
}

// ---------- OBRAS SOCIALES ----------

export async function createObraSocialAction(formData: FormData) {
  const session = await requireRole("PSICOLOGO");

  const nombre = String(formData.get("nombre") || "").trim();
  // Una etiqueta de campo por línea, ej: "Token / código de autorización"
  const camposRaw = String(formData.get("campos") || "");
  const labels = camposRaw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (!nombre) {
    return { error: "Ponele un nombre a la obra social." };
  }

  const usedKeys = new Set<string>();
  const campos = labels.map((label) => {
    let key = slugifyKey(label);
    let i = 2;
    while (usedKeys.has(key)) {
      key = `${slugifyKey(label)}_${i++}`;
    }
    usedKeys.add(key);
    return { key, label };
  });

  const db = getDb();
  const id = newId("os_");
  db.prepare(
    `INSERT INTO obras_sociales (id, psicologo_id, nombre, campos, created_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, session.userId, nombre, JSON.stringify(campos), nowIso());

  revalidatePath("/psicologo/obras-sociales");
  revalidatePath("/psicologo/pacientes");
  return { success: true };
}

export async function deleteObraSocialAction(obraSocialId: string) {
  const session = await requireRole("PSICOLOGO");
  const db = getDb();
  const os = db
    .prepare(`SELECT id FROM obras_sociales WHERE id = ? AND psicologo_id = ?`)
    .get(obraSocialId, session.userId);
  if (!os) return { error: "No encontrada." };

  // Los pacientes que la tenían cargada quedan sin obra social asignada,
  // no se borra nada de ellos.
  db.prepare(`UPDATE users SET obra_social_id = NULL WHERE obra_social_id = ?`).run(
    obraSocialId
  );
  db.prepare(`DELETE FROM obras_sociales WHERE id = ?`).run(obraSocialId);

  revalidatePath("/psicologo/obras-sociales");
  revalidatePath("/psicologo/pacientes");
  return { success: true };
}

export async function updatePatientObraSocialAction(formData: FormData) {
  const session = await requireRole("PSICOLOGO");

  const patientId = String(formData.get("patientId") || "");
  const obraSocialId = String(formData.get("obraSocialId") || "") || null;
  const numeroAfiliado =
    String(formData.get("numeroAfiliado") || "").trim() || null;
  const modalidadCobro = (
    String(formData.get("modalidadCobro") || "PARTICULAR") ===
    "OBRA_SOCIAL_DIRECTO"
      ? "OBRA_SOCIAL_DIRECTO"
      : "PARTICULAR"
  ) as ModalidadCobro;

  const patient = getUserById(patientId);
  if (!patient || patient.psicologo_id !== session.userId) {
    return { error: "No autorizado." };
  }

  getDb()
    .prepare(
      `UPDATE users SET obra_social_id = ?, obra_social_numero_afiliado = ?, modalidad_cobro = ?
       WHERE id = ?`
    )
    .run(obraSocialId, numeroAfiliado, modalidadCobro, patientId);

  revalidatePath("/psicologo/pacientes");
  revalidatePath("/psicologo/facturacion");
  return { success: true };
}

// ---------- PERFIL PROFESIONAL (datos para recibos) ----------

export async function updateProfesionalProfileAction(formData: FormData) {
  const session = await requireRole("PSICOLOGO");

  const matricula = String(formData.get("matricula") || "").trim() || null;
  const cuit = String(formData.get("cuit") || "").trim() || null;
  const phone = String(formData.get("phone") || "").trim() || null;

  getDb()
    .prepare(`UPDATE users SET matricula = ?, cuit = ?, phone = ? WHERE id = ?`)
    .run(matricula, cuit, phone, session.userId);

  revalidatePath("/psicologo/perfil");
  revalidatePath("/paciente/comprobante");
  return { success: true };
}

// ---------- WHATSAPP ----------

export async function processWhatsAppQueueAction() {
  await requireRole("PSICOLOGO");
  const result = await processQueue();
  revalidatePath("/psicologo/whatsapp");
  revalidatePath("/paciente/dashboard");
  return result;
}
