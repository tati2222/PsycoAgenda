-- Esquema de base de datos: Agenda SaaS para Psicólogos
-- SQLite (desarrollo/demo). Para producción migrar a Postgres/MySQL (ver README.md).

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('PSICOLOGO','PACIENTE')),
  psicologo_id TEXT REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  psicologo_id TEXT NOT NULL REFERENCES users(id),
  patient_id TEXT NOT NULL REFERENCES users(id),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PROGRAMADO' CHECK (status IN ('PROGRAMADO','CONFIRMADO','COMPLETADO','CANCELADO','AUSENTE')),
  notes TEXT,
  price REAL,
  modality TEXT NOT NULL DEFAULT 'PRESENCIAL' CHECK (modality IN ('PRESENCIAL','VIRTUAL')),
  video_call_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES users(id),
  appointment_id TEXT REFERENCES appointments(id),
  amount REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDIENTE' CHECK (status IN ('PENDIENTE','PAGADO','VENCIDO','CANCELADO')),
  due_date TEXT NOT NULL,
  paid_at TEXT,
  method TEXT,
  payment_link TEXT,
  verification_code TEXT UNIQUE,
  checked_in INTEGER NOT NULL DEFAULT 0,
  checked_in_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY,
  psicologo_id TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL CHECK (type IN ('ARTICULO','VIDEO','AUDIO','EJERCICIO','PDF','ENLACE')),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES users(id),
  created_by_id TEXT NOT NULL REFERENCES users(id),
  material_id TEXT REFERENCES materials(id),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'PENDIENTE' CHECK (status IN ('PENDIENTE','EN_PROGRESO','COMPLETADA')),
  assigned_at TEXT NOT NULL DEFAULT (datetime('now')),
  due_date TEXT,
  patient_response TEXT,
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS clinical_records (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES users(id),
  created_by_id TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS medical_forms (
  id TEXT PRIMARY KEY,
  patient_id TEXT UNIQUE NOT NULL REFERENCES users(id),
  birth_date TEXT,
  diagnosis TEXT,
  medications TEXT,
  allergies TEXT,
  emergency_contact TEXT,
  emergency_phone TEXT,
  notes TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES users(id),
  type TEXT NOT NULL CHECK (type IN ('RECORDATORIO_TURNO','RECORDATORIO_PAGO','CONFIRMACION_TURNO','ENVIO_MATERIAL','ENVIO_ACTIVIDAD','BIENVENIDA','OTRO')),
  content TEXT NOT NULL,
  scheduled_for TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PROGRAMADO' CHECK (status IN ('PROGRAMADO','ENVIADO','FALLIDO','CANCELADO')),
  sent_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  appointment_id TEXT REFERENCES appointments(id),
  payment_id TEXT REFERENCES payments(id),
  activity_id TEXT REFERENCES activities(id)
);

CREATE INDEX IF NOT EXISTS idx_appointments_psicologo ON appointments(psicologo_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_payments_patient ON payments(patient_id);
CREATE INDEX IF NOT EXISTS idx_activities_patient ON activities(patient_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_patient ON whatsapp_messages(patient_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_status ON whatsapp_messages(status, scheduled_for);
CREATE INDEX IF NOT EXISTS idx_users_psicologo ON users(psicologo_id);
CREATE INDEX IF NOT EXISTS idx_payments_verification_code ON payments(verification_code);
