import { getDb } from "./db";
import type {
  ActivityRow,
  AppointmentRow,
  ClinicalRecordRow,
  MaterialRow,
  MedicalFormRow,
  ObraSocialRow,
  PaymentRow,
  UserRow,
  WhatsAppMessageRow,
} from "./types";

export function getUserById(id: string): UserRow | undefined {
  return getDb().prepare(`SELECT * FROM users WHERE id = ?`).get(id) as
    | UserRow
    | undefined;
}

export function getUserByEmail(email: string): UserRow | undefined {
  return getDb()
    .prepare(`SELECT * FROM users WHERE email = ?`)
    .get(email.toLowerCase().trim()) as UserRow | undefined;
}

export function listPatientsOf(psicologoId: string): UserRow[] {
  return getDb()
    .prepare(
      `SELECT * FROM users WHERE psicologo_id = ? AND role = 'PACIENTE' ORDER BY name ASC`
    )
    .all(psicologoId) as UserRow[];
}

export function listAppointmentsOf(
  psicologoId: string,
  opts: { from?: string; limit?: number } = {}
): (AppointmentRow & { patient_name: string })[] {
  const db = getDb();
  const from = opts.from ?? "1970-01-01";
  const limit = opts.limit ?? 200;
  return db
    .prepare(
      `SELECT a.*, u.name as patient_name
       FROM appointments a JOIN users u ON u.id = a.patient_id
       WHERE a.psicologo_id = ? AND a.start_time >= ?
       ORDER BY a.start_time ASC LIMIT ?`
    )
    .all(psicologoId, from, limit) as (AppointmentRow & {
    patient_name: string;
  })[];
}

export function listAppointmentsOfPatient(
  patientId: string
): (AppointmentRow & { psicologo_name: string })[] {
  return getDb()
    .prepare(
      `SELECT a.*, u.name as psicologo_name
       FROM appointments a JOIN users u ON u.id = a.psicologo_id
       WHERE a.patient_id = ? ORDER BY a.start_time DESC`
    )
    .all(patientId) as (AppointmentRow & { psicologo_name: string })[];
}

export function listPaymentsOfPatient(patientId: string): PaymentRow[] {
  return getDb()
    .prepare(
      `SELECT * FROM payments WHERE patient_id = ? ORDER BY due_date DESC`
    )
    .all(patientId) as PaymentRow[];
}

export function listPaymentsOfPsicologo(
  psicologoId: string
): (PaymentRow & { patient_name: string })[] {
  return getDb()
    .prepare(
      `SELECT p.*, u.name as patient_name
       FROM payments p JOIN users u ON u.id = p.patient_id
       WHERE u.psicologo_id = ? ORDER BY p.due_date DESC`
    )
    .all(psicologoId) as (PaymentRow & { patient_name: string })[];
}

export function listActivitiesOfPatient(patientId: string): ActivityRow[] {
  return getDb()
    .prepare(
      `SELECT * FROM activities WHERE patient_id = ? ORDER BY assigned_at DESC`
    )
    .all(patientId) as ActivityRow[];
}

export function listActivitiesCreatedBy(
  psicologoId: string
): (ActivityRow & { patient_name: string })[] {
  return getDb()
    .prepare(
      `SELECT act.*, u.name as patient_name
       FROM activities act JOIN users u ON u.id = act.patient_id
       WHERE act.created_by_id = ? ORDER BY act.assigned_at DESC`
    )
    .all(psicologoId) as (ActivityRow & { patient_name: string })[];
}

export function listMaterialsOf(psicologoId: string): MaterialRow[] {
  return getDb()
    .prepare(
      `SELECT * FROM materials WHERE psicologo_id = ? ORDER BY created_at DESC`
    )
    .all(psicologoId) as MaterialRow[];
}

export function listMaterialsAssignedToPatient(
  patientId: string
): (MaterialRow & { activity_id: string; activity_status: string })[] {
  return getDb()
    .prepare(
      `SELECT m.*, act.id as activity_id, act.status as activity_status
       FROM activities act
       JOIN materials m ON m.id = act.material_id
       WHERE act.patient_id = ? ORDER BY act.assigned_at DESC`
    )
    .all(patientId) as (MaterialRow & {
    activity_id: string;
    activity_status: string;
  })[];
}

export function listClinicalRecordsOfPatient(
  patientId: string
): ClinicalRecordRow[] {
  return getDb()
    .prepare(
      `SELECT * FROM clinical_records WHERE patient_id = ? ORDER BY created_at DESC`
    )
    .all(patientId) as ClinicalRecordRow[];
}

export function getMedicalFormOfPatient(
  patientId: string
): MedicalFormRow | undefined {
  return getDb()
    .prepare(`SELECT * FROM medical_forms WHERE patient_id = ?`)
    .get(patientId) as MedicalFormRow | undefined;
}

export function listWhatsAppMessagesOfPsicologo(
  psicologoId: string,
  limit = 100
): (WhatsAppMessageRow & { patient_name: string })[] {
  return getDb()
    .prepare(
      `SELECT w.*, u.name as patient_name
       FROM whatsapp_messages w JOIN users u ON u.id = w.patient_id
       WHERE u.psicologo_id = ?
       ORDER BY w.scheduled_for DESC LIMIT ?`
    )
    .all(psicologoId, limit) as (WhatsAppMessageRow & {
    patient_name: string;
  })[];
}

export function listWhatsAppMessagesOfPatient(
  patientId: string
): WhatsAppMessageRow[] {
  return getDb()
    .prepare(
      `SELECT * FROM whatsapp_messages WHERE patient_id = ? ORDER BY scheduled_for DESC`
    )
    .all(patientId) as WhatsAppMessageRow[];
}

// ---------- OBRAS SOCIALES ----------

export function listObrasSocialesOf(psicologoId: string): ObraSocialRow[] {
  return getDb()
    .prepare(
      `SELECT * FROM obras_sociales WHERE psicologo_id = ? ORDER BY nombre ASC`
    )
    .all(psicologoId) as ObraSocialRow[];
}

export function getObraSocialById(id: string): ObraSocialRow | undefined {
  return getDb().prepare(`SELECT * FROM obras_sociales WHERE id = ?`).get(id) as
    | ObraSocialRow
    | undefined;
}

/**
 * Pagos de pacientes que facturan directo a una obra social (no particular),
 * para la pantalla de "Facturación a obras sociales". Incluye el nombre del
 * paciente, su número de afiliado y el nombre de la obra social.
 */
export function listPagosObraSocialOf(
  psicologoId: string
): (PaymentRow & {
  patient_name: string;
  obra_social_numero_afiliado: string | null;
  obra_social_nombre: string | null;
  obra_social_campos: string | null;
})[] {
  return getDb()
    .prepare(
      `SELECT p.*, u.name as patient_name, u.obra_social_numero_afiliado,
              os.nombre as obra_social_nombre, os.campos as obra_social_campos
       FROM payments p
       JOIN users u ON u.id = p.patient_id
       LEFT JOIN obras_sociales os ON os.id = u.obra_social_id
       WHERE u.psicologo_id = ? AND u.modalidad_cobro = 'OBRA_SOCIAL_DIRECTO'
       ORDER BY p.due_date DESC`
    )
    .all(psicologoId) as (PaymentRow & {
    patient_name: string;
    obra_social_numero_afiliado: string | null;
    obra_social_nombre: string | null;
    obra_social_campos: string | null;
  })[];
}

export function countPendingWhatsApp(psicologoId: string): number {
  const row = getDb()
    .prepare(
      `SELECT COUNT(*) as c FROM whatsapp_messages w
       JOIN users u ON u.id = w.patient_id
       WHERE u.psicologo_id = ? AND w.status = 'PROGRAMADO'`
    )
    .get(psicologoId) as { c: number };
  return row.c;
}
