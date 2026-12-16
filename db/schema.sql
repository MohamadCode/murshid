-- Murshid (مُرشد) database schema — works on PostgreSQL 15+ (Supabase) and PGlite
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student','faculty','advisor','counselor','librarian','security','company','disability','admin')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS majors (
  code TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  college_ar TEXT,
  college_en TEXT,
  total_credits INT DEFAULT 132
);

CREATE TABLE IF NOT EXISTS students (
  user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  student_no TEXT UNIQUE,
  major_code TEXT REFERENCES majors(code),
  level INT DEFAULT 1,
  gpa NUMERIC(3,2) DEFAULT 0,
  prev_gpa NUMERIC(3,2),
  credits_done INT DEFAULT 0,
  max_credits INT DEFAULT 18,
  attendance_rate NUMERIC(4,2) DEFAULT 0.95,
  warnings INT DEFAULT 0,
  skills TEXT[] DEFAULT '{}',
  career_goal TEXT,
  interests TEXT[] DEFAULT '{}',
  study_style TEXT,
  free_slots TEXT[] DEFAULT '{}',
  seeking_roommate BOOLEAN DEFAULT false,
  roommate JSONB DEFAULT '{}',
  points INT DEFAULT 0,
  is_new BOOLEAN DEFAULT false,
  consent_wellbeing BOOLEAN DEFAULT false,
  consent_matching BOOLEAN DEFAULT true,
  financial_need BOOLEAN DEFAULT false,
  accessibility JSONB DEFAULT '{}',
  advisor_id INT REFERENCES users(id),
  gender TEXT DEFAULT 'F',
  city TEXT DEFAULT 'الرياض'
);

CREATE TABLE IF NOT EXISTS courses (
  code TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  credits INT DEFAULT 3,
  major_code TEXT,
  level INT DEFAULT 1,
  type TEXT DEFAULT 'core',
  prereqs TEXT[] DEFAULT '{}',
  description_ar TEXT,
  description_en TEXT,
  skills TEXT[] DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS enrollments (
  id SERIAL PRIMARY KEY,
  student_id INT REFERENCES users(id) ON DELETE CASCADE,
  course_code TEXT REFERENCES courses(code),
  term TEXT,
  grade TEXT,
  points NUMERIC(3,2),
  status TEXT DEFAULT 'completed',
  section_id INT,
  absences INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS buildings (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  category TEXT,
  x INT, y INT, w INT, h INT,
  floors INT DEFAULT 2,
  has_elevator BOOLEAN DEFAULT true,
  has_ramp BOOLEAN DEFAULT true,
  facilities TEXT[] DEFAULT '{}',
  hours TEXT DEFAULT '07:00 - 17:00'
);

CREATE TABLE IF NOT EXISTS rooms (
  id SERIAL PRIMARY KEY,
  building_id INT REFERENCES buildings(id) ON DELETE CASCADE,
  room_no TEXT NOT NULL,
  name_ar TEXT,
  name_en TEXT,
  kind TEXT DEFAULT 'classroom',
  floor INT DEFAULT 1,
  capacity INT DEFAULT 40,
  occupancy INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sections (
  id SERIAL PRIMARY KEY,
  course_code TEXT REFERENCES courses(code),
  section_no TEXT,
  term TEXT,
  instructor TEXT,
  instructor_id INT REFERENCES users(id),
  days TEXT[],
  start_min INT,
  end_min INT,
  room_id INT REFERENCES rooms(id),
  capacity INT DEFAULT 40,
  enrolled INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS seat_watches (
  id SERIAL PRIMARY KEY,
  student_id INT REFERENCES users(id) ON DELETE CASCADE,
  section_id INT REFERENCES sections(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS books (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT,
  year INT,
  category TEXT,
  language TEXT DEFAULT 'en',
  isbn TEXT,
  copies INT DEFAULT 1,
  available INT DEFAULT 1,
  summary TEXT,
  keywords TEXT[] DEFAULT '{}',
  course_codes TEXT[] DEFAULT '{}',
  url TEXT,
  search_text TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS books_fts ON books USING GIN (to_tsvector('simple', coalesce(search_text,'')));

CREATE TABLE IF NOT EXISTS loans (
  id SERIAL PRIMARY KEY,
  book_id INT REFERENCES books(id) ON DELETE CASCADE,
  student_id INT REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'reserved',
  created_at TIMESTAMPTZ DEFAULT now(),
  due_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS scholarships (
  id SERIAL PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  provider TEXT,
  kind TEXT DEFAULT 'internal',
  amount TEXT,
  deadline DATE,
  min_gpa NUMERIC(3,2) DEFAULT 0,
  majors TEXT[] DEFAULT '{}',
  min_level INT DEFAULT 1,
  max_level INT DEFAULT 10,
  need_based BOOLEAN DEFAULT false,
  description_ar TEXT,
  description_en TEXT,
  documents TEXT[] DEFAULT '{}',
  url TEXT
);

CREATE TABLE IF NOT EXISTS scholarship_apps (
  id SERIAL PRIMARY KEY,
  scholarship_id INT REFERENCES scholarships(id) ON DELETE CASCADE,
  student_id INT REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'submitted',
  kind TEXT DEFAULT 'regular',
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS opportunities (
  id SERIAL PRIMARY KEY,
  company_id INT REFERENCES users(id),
  company_name TEXT,
  title TEXT NOT NULL,
  kind TEXT DEFAULT 'coop',
  majors TEXT[] DEFAULT '{}',
  min_gpa NUMERIC(3,2) DEFAULT 0,
  min_credits INT DEFAULT 0,
  skills TEXT[] DEFAULT '{}',
  city TEXT,
  duration TEXT,
  description TEXT,
  deadline DATE,
  url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY,
  opportunity_id INT REFERENCES opportunities(id) ON DELETE CASCADE,
  student_id INT REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'submitted',
  match INT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cvs (
  student_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data JSONB,
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mood_entries (
  id SERIAL PRIMARY KEY,
  student_id INT REFERENCES users(id) ON DELETE CASCADE,
  mood INT,
  stress INT,
  sleep NUMERIC(3,1),
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wellbeing_alerts (
  id SERIAL PRIMARY KEY,
  student_id INT REFERENCES users(id) ON DELETE CASCADE,
  level INT DEFAULT 1,
  source TEXT,
  reason TEXT,
  status TEXT DEFAULT 'new',
  shared BOOLEAN DEFAULT false,
  anonymous BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS appointments (
  id SERIAL PRIMARY KEY,
  student_id INT REFERENCES users(id) ON DELETE CASCADE,
  staff_id INT REFERENCES users(id),
  kind TEXT DEFAULT 'counseling',
  starts_at TIMESTAMPTZ,
  status TEXT DEFAULT 'requested',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS study_groups (
  id SERIAL PRIMARY KEY,
  course_code TEXT REFERENCES courses(code),
  name TEXT,
  slot TEXT,
  room TEXT,
  members INT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  from_id INT REFERENCES users(id) ON DELETE CASCADE,
  to_id INT REFERENCES users(id) ON DELETE CASCADE,
  body TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS accommodation_requests (
  id SERIAL PRIMARY KEY,
  student_id INT REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT,
  details TEXT,
  status TEXT DEFAULT 'new',
  response TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS iot_devices (
  id TEXT PRIMARY KEY,
  kind TEXT,
  building_code TEXT,
  room_id INT REFERENCES rooms(id),
  label_ar TEXT,
  label_en TEXT,
  last_value JSONB DEFAULT '{}',
  last_seen TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS incidents (
  id SERIAL PRIMARY KEY,
  source TEXT,
  kind TEXT DEFAULT 'panic',
  student_id INT REFERENCES users(id) ON DELETE SET NULL,
  device_id TEXT,
  building_code TEXT,
  x INT, y INT,
  status TEXT DEFAULT 'open',
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS broadcasts (
  id SERIAL PRIMARY KEY,
  title TEXT,
  body TEXT,
  level TEXT DEFAULT 'info',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  title TEXT,
  body TEXT,
  link TEXT,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title_ar TEXT, title_en TEXT,
  club TEXT,
  starts_at TIMESTAMPTZ,
  location TEXT,
  tags TEXT[] DEFAULT '{}',
  volunteer_hours INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS event_rsvps (
  event_id INT REFERENCES events(id) ON DELETE CASCADE,
  student_id INT REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, student_id)
);

CREATE TABLE IF NOT EXISTS deadlines (
  id SERIAL PRIMARY KEY,
  title_ar TEXT, title_en TEXT,
  date DATE,
  kind TEXT
);

CREATE TABLE IF NOT EXISTS materials (
  id SERIAL PRIMARY KEY,
  course_code TEXT,
  title TEXT,
  filename TEXT,
  pages INT DEFAULT 0,
  status TEXT DEFAULT 'ready',
  uploaded_by INT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS material_pages (
  id BIGSERIAL PRIMARY KEY,
  material_id INT REFERENCES materials(id) ON DELETE CASCADE,
  course_code TEXT,
  page_no INT,
  content TEXT,
  search_text TEXT
);
CREATE INDEX IF NOT EXISTS material_pages_fts ON material_pages USING GIN (to_tsvector('simple', coalesce(search_text,'')));
CREATE INDEX IF NOT EXISTS material_pages_course ON material_pages (course_code);

CREATE TABLE IF NOT EXISTS ai_usage (
  user_id INT,
  day DATE,
  count INT DEFAULT 0,
  PRIMARY KEY (user_id, day)
);

CREATE TABLE IF NOT EXISTS ai_feedback (
  id SERIAL PRIMARY KEY,
  user_id INT,
  question TEXT,
  answer TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
