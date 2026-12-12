import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

// Singleton de conexión a SQLite, seguro para el hot-reload de Next.js en dev.
// En producción, reemplazar por Postgres/MySQL (ver README.md "Pasar a producción").

declare global {
  // eslint-disable-next-line no-var
  var __psicoDb: Database.Database | undefined;
}

function createConnection(): Database.Database {
  const dbPath = path.join(process.cwd(), "data", "app.db");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  const schemaPath = path.join(process.cwd(), "db", "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf-8");
  db.exec(schema);

  runMigrations(db);

  return db;
}

/**
 * Migraciones aditivas simples (SQLite no soporta "ADD COLUMN IF NOT EXISTS").
 * Permite que una base de datos creada con una versión anterior del esquema
 * (antes de agregar modalidad/QR/check-in) se actualice sola sin perder datos.
 */
function runMigrations(db: Database.Database) {
  const columnExists = (table: string, column: string): boolean => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as {
      name: string;
    }[];
    return cols.some((c) => c.name === column);
  };

  const migrations: { table: string; column: string; ddl: string }[] = [
    {
      table: "appointments",
      column: "modality",
      ddl: `ALTER TABLE appointments ADD COLUMN modality TEXT NOT NULL DEFAULT 'PRESENCIAL'`,
    },
    {
      table: "appointments",
      column: "video_call_url",
      ddl: `ALTER TABLE appointments ADD COLUMN video_call_url TEXT`,
    },
    {
      table: "payments",
      column: "payment_link",
      ddl: `ALTER TABLE payments ADD COLUMN payment_link TEXT`,
    },
    {
      table: "payments",
      column: "verification_code",
      ddl: `ALTER TABLE payments ADD COLUMN verification_code TEXT`,
    },
    {
      table: "payments",
      column: "checked_in",
      ddl: `ALTER TABLE payments ADD COLUMN checked_in INTEGER NOT NULL DEFAULT 0`,
    },
    {
      table: "payments",
      column: "checked_in_at",
      ddl: `ALTER TABLE payments ADD COLUMN checked_in_at TEXT`,
    },
    {
      table: "payments",
      column: "obra_social_datos",
      ddl: `ALTER TABLE payments ADD COLUMN obra_social_datos TEXT`,
    },
    {
      table: "users",
      column: "obra_social_id",
      ddl: `ALTER TABLE users ADD COLUMN obra_social_id TEXT REFERENCES obras_sociales(id)`,
    },
    {
      table: "users",
      column: "obra_social_numero_afiliado",
      ddl: `ALTER TABLE users ADD COLUMN obra_social_numero_afiliado TEXT`,
    },
    {
      table: "users",
      column: "modalidad_cobro",
      ddl: `ALTER TABLE users ADD COLUMN modalidad_cobro TEXT NOT NULL DEFAULT 'PARTICULAR'`,
    },
    {
      table: "users",
      column: "matricula",
      ddl: `ALTER TABLE users ADD COLUMN matricula TEXT`,
    },
    {
      table: "users",
      column: "cuit",
      ddl: `ALTER TABLE users ADD COLUMN cuit TEXT`,
    },
  ];

  for (const m of migrations) {
    if (!columnExists(m.table, m.column)) {
      db.exec(m.ddl);
    }
  }
}

export function getDb(): Database.Database {
  if (!global.__psicoDb) {
    global.__psicoDb = createConnection();
  }
  return global.__psicoDb;
}

export function newId(prefix = ""): string {
  const random = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36);
  return `${prefix}${time}${random}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
