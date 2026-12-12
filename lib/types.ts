export type Role = "PSICOLOGO" | "PACIENTE";

export type EstadoTurno =
  | "PROGRAMADO"
  | "CONFIRMADO"
  | "COMPLETADO"
  | "CANCELADO"
  | "AUSENTE";

export type EstadoPago = "PENDIENTE" | "PAGADO" | "VENCIDO" | "CANCELADO";

export type Modalidad = "PRESENCIAL" | "VIRTUAL";

export type EstadoActividad = "PENDIENTE" | "EN_PROGRESO" | "COMPLETADA";

export type TipoMaterial =
  | "ARTICULO"
  | "VIDEO"
  | "AUDIO"
  | "EJERCICIO"
  | "PDF"
  | "ENLACE";

export type TipoMensajeWhatsApp =
  | "RECORDATORIO_TURNO"
  | "RECORDATORIO_PAGO"
  | "CONFIRMACION_TURNO"
  | "ENVIO_MATERIAL"
  | "ENVIO_ACTIVIDAD"
  | "BIENVENIDA"
  | "OTRO";

export type EstadoMensajeWhatsApp =
  | "PROGRAMADO"
  | "ENVIADO"
  | "FALLIDO"
  | "CANCELADO";

export type ModalidadCobro = "PARTICULAR" | "OBRA_SOCIAL_DIRECTO";

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  phone: string | null;
  role: Role;
  psicologo_id: string | null;
  obra_social_id: string | null;
  obra_social_numero_afiliado: string | null;
  modalidad_cobro: ModalidadCobro;
  matricula: string | null;
  cuit: string | null;
  created_at: string;
}

export interface CampoObraSocial {
  key: string;
  label: string;
}

export interface ObraSocialRow {
  id: string;
  psicologo_id: string;
  nombre: string;
  campos: string; // JSON de CampoObraSocial[]
  created_at: string;
}

export interface AppointmentRow {
  id: string;
  psicologo_id: string;
  patient_id: string;
  start_time: string;
  end_time: string;
  status: EstadoTurno;
  notes: string | null;
  price: number | null;
  modality: Modalidad;
  video_call_url: string | null;
  created_at: string;
}

export interface PaymentRow {
  id: string;
  patient_id: string;
  appointment_id: string | null;
  amount: number;
  status: EstadoPago;
  due_date: string;
  paid_at: string | null;
  method: string | null;
  payment_link: string | null;
  verification_code: string | null;
  checked_in: number;
  checked_in_at: string | null;
  obra_social_datos: string | null; // JSON Record<string,string> con los campos de la obra social de ese paciente
  created_at: string;
}

export interface MaterialRow {
  id: string;
  psicologo_id: string;
  title: string;
  description: string | null;
  type: TipoMaterial;
  content: string;
  created_at: string;
}

export interface ActivityRow {
  id: string;
  patient_id: string;
  created_by_id: string;
  material_id: string | null;
  title: string;
  description: string | null;
  status: EstadoActividad;
  assigned_at: string;
  due_date: string | null;
  patient_response: string | null;
  completed_at: string | null;
}

export interface ClinicalRecordRow {
  id: string;
  patient_id: string;
  created_by_id: string;
  title: string;
  content: string;
  created_at: string;
}

export interface MedicalFormRow {
  id: string;
  patient_id: string;
  birth_date: string | null;
  diagnosis: string | null;
  medications: string | null;
  allergies: string | null;
  emergency_contact: string | null;
  emergency_phone: string | null;
  notes: string | null;
  updated_at: string;
}

export interface WhatsAppMessageRow {
  id: string;
  patient_id: string;
  type: TipoMensajeWhatsApp;
  content: string;
  scheduled_for: string;
  status: EstadoMensajeWhatsApp;
  sent_at: string | null;
  created_at: string;
  appointment_id: string | null;
  payment_id: string | null;
  activity_id: string | null;
}

export interface SessionPayload {
  userId: string;
  role: Role;
  name: string;
  [key: string]: unknown;
}
