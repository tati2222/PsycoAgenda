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
  -- Datos de obra social del paciente (nulos si no aplica)
  obra_social_id TEXT REFERENCES obras_sociales(id),
  obra_social_numero_afiliado TEXT,
  modalidad_cobro TEXT NOT NULL DEFAULT 'PARTICULAR' CHECK (modalidad_cobro IN ('PARTICULAR','OBRA_SOCIAL_DIRECTO')),
  -- Datos profesionales del psicólogo, para recibos (nulos si no aplica)
  matricula TEXT,
  cuit TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Catálogo de obras sociales que maneja cada psicólogo, con los campos
-- extra que cada una pide para facturar (ej: OSDE pide un código/token por
-- sesión). "campos" es un JSON: [{"key":"token","label":"Token / código de autorización"}]
CREATE TABLE IF NOT EXISTS obras_sociales (
  id TEXT PRIMARY KEY,
  psicologo_id TEXT NOT NULL REFERENCES users(id),
  nombre TEXT NOT NULL,
  campos TEXT NOT NULL DEFAULT '[]',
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
  obra_social_datos TEXT,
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
CREATE INDEX IF NOT EXISTS idx_obras_sociales_psicologo ON obras_sociales(psicologo_id);
CREATE INDEX IF NOT EXISTS idx_users_obra_social ON users(obra_social_id);
