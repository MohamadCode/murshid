// Idempotent schema upgrades. Runs on every boot (cheap) so an already-deployed
// database picks up new columns and tables without a full reset.
export const MIGRATIONS_SQL = `
-- ---------- students: journey stages ----------
ALTER TABLE students ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
ALTER TABLE students ADD COLUMN IF NOT EXISTS grad_term TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS employer TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS job_title TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS story TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS college TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS enrolled_year INT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS activities JSONB DEFAULT '[]';

-- ---------- users: real accounts ----------
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INT DEFAULT 1;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_ip TEXT;
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;

-- passwordless accounts have no password at all
DO $$ BEGIN
  ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
  ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN
    ('student','faculty','advisor','counselor','librarian','security','company','disability','admin','doctor','dentist'));
EXCEPTION WHEN others THEN NULL; END $$;

-- ---------- one person, several roles ----------
CREATE TABLE IF NOT EXISTS user_roles (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  granted_by INT,
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (user_id, role)
);

-- ---------- passwordless sign-in codes ----------
CREATE TABLE IF NOT EXISTS auth_codes (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'login',
  payload JSONB DEFAULT '{}',
  attempts INT DEFAULT 0,
  consumed BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL,
  ip TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_codes_email ON auth_codes (lower(email), created_at DESC);

-- ---------- documented consent (PDPL) ----------
CREATE TABLE IF NOT EXISTS consents (
  id BIGSERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  granted BOOLEAN DEFAULT true,
  version TEXT,
  ip TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ---------- audit trail (never stores counselling content) ----------
CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  actor_id INT,
  actor_email TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id TEXT,
  meta JSONB DEFAULT '{}',
  ip TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_log_created ON audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS audit_log_actor ON audit_log (actor_id);
CREATE INDEX IF NOT EXISTS audit_log_action ON audit_log (action);

-- ---------- rate limiting ----------
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,
  count INT DEFAULT 0,
  window_start TIMESTAMPTZ DEFAULT now()
);

-- ---------- employers ----------
CREATE TABLE IF NOT EXISTS organizations (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  cr_number TEXT,
  size_class TEXT,
  sector TEXT,
  city TEXT,
  website TEXT,
  contact_name TEXT,
  contact_phone TEXT,
  status TEXT DEFAULT 'pending',
  reviewed_by INT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ---------- course plan: levels, prerequisites, summer ----------
ALTER TABLE courses ADD COLUMN IF NOT EXISTS summer_eligible BOOLEAN DEFAULT true;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS is_coop BOOLEAN DEFAULT false;

-- the daily mood check-in was removed from the product
DROP TABLE IF EXISTS mood_entries CASCADE;

-- ---------- clinics: counselling, general medicine, dentistry ----------
CREATE TABLE IF NOT EXISTS clinic_providers (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  title_ar TEXT,
  title_en TEXT,
  room TEXT,
  active BOOLEAN DEFAULT true
);
CREATE TABLE IF NOT EXISTS clinic_slots (
  id BIGSERIAL PRIMARY KEY,
  provider_id INT REFERENCES clinic_providers(id) ON DELETE CASCADE,
  starts_at TIMESTAMPTZ NOT NULL,
  minutes INT DEFAULT 30,
  booked_by INT REFERENCES users(id) ON DELETE SET NULL,
  booked_at TIMESTAMPTZ,
  reason TEXT,
  status TEXT DEFAULT 'open'
);
CREATE UNIQUE INDEX IF NOT EXISTS clinic_slots_unique ON clinic_slots (provider_id, starts_at);
CREATE INDEX IF NOT EXISTS clinic_slots_open ON clinic_slots (starts_at) WHERE status = 'open';
`;
