/**
 * Database initialisation script for Docker.
 * Creates tables if they don't exist and seeds initial users.
 * Run before starting the server: node scripts/setup-db.mjs
 */

import pg from "pg";

const { Client } = pg;

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("ERROR: DATABASE_URL environment variable is not set.");
  process.exit(1);
}

const client = new Client({ connectionString: DATABASE_URL });

const SETUP_SQL = `
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  password    TEXT NOT NULL,
  role        TEXT NOT NULL DEFAULT 'lawyer',
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add columns if they don't exist (for migration)
ALTER TABLE users ADD COLUMN IF NOT EXISTS password TEXT NOT NULL DEFAULT 'changeme';
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE users ALTER COLUMN password DROP DEFAULT;

-- Legal requests table
CREATE TABLE IF NOT EXISTS legal_requests (
  id                   SERIAL PRIMARY KEY,
  code                 INTEGER,
  date_received        DATE,
  from_whom            TEXT NOT NULL,
  document_number      TEXT,
  guarantor            TEXT,
  assigned_to_id       INTEGER REFERENCES users(id),
  document_type        TEXT,
  direction_type       TEXT,
  reply_to_department  TEXT,
  reply_to_name        TEXT,
  brief_content        TEXT NOT NULL,
  case_closed          BOOLEAN NOT NULL DEFAULT false,
  sent_at              DATE,
  control_date         DATE,
  status               TEXT NOT NULL DEFAULT 'new',
  notes                TEXT,
  object_address       TEXT,
  government_authority TEXT,
  created_by_id        INTEGER NOT NULL REFERENCES users(id),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  title                TEXT,
  description          TEXT,
  client_name          TEXT,
  client_phone         TEXT,
  client_email         TEXT,
  file_url             TEXT,
  file_name            TEXT,
  request_type         TEXT,
  priority             TEXT,
  resolution           TEXT
);

-- Add new columns for legal_requests if they don't exist
ALTER TABLE legal_requests ADD COLUMN IF NOT EXISTS reply_to_department TEXT;
ALTER TABLE legal_requests ADD COLUMN IF NOT EXISTS reply_to_name TEXT;

-- Attachments table
CREATE TABLE IF NOT EXISTS attachments (
  id          SERIAL PRIMARY KEY,
  request_id  INTEGER NOT NULL REFERENCES legal_requests(id) ON DELETE CASCADE,
  file_name   TEXT NOT NULL,
  file_url    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed initial users (password: admin123 for admin, 123456 for others)
-- Passwords will be hashed properly by the server on first login if needed
INSERT INTO users (name, email, password, role, is_active) VALUES
  ('Администратор', 'admin@legal.ru', 'admin123', 'admin', true),
  ('Светлана Соколова', 'svetlana@legal.ru', '123456', 'secretary', true),
  ('Иван Петров', 'ivan@legal.ru', '123456', 'lawyer', true),
  ('Мария Сидорова', 'maria@legal.ru', '123456', 'lawyer', true),
  ('Дмитрий Козлов', 'dmitry@legal.ru', '123456', 'lawyer', true)
ON CONFLICT (email) DO NOTHING
RETURNING id, email, password;
`;

async function retry(fn, retries = 10, delay = 2000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === retries - 1) throw err;
      console.log(`Database not ready, retrying in ${delay / 1000}s... (${i + 1}/${retries})`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

await retry(async () => {
  await client.connect();
  console.log("Connected to database.");
  await client.query(SETUP_SQL);
  console.log("Database schema initialised and users seeded.");
  await client.end();
});
