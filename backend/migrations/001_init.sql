CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  industry TEXT NOT NULL CHECK (industry IN ('retail_clothing','restaurant','pharmacy','general')),
  city TEXT,
  is_sample BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner','employee')),
  preferred_language TEXT NOT NULL DEFAULT 'roman_ur' CHECK (preferred_language IN ('ur','roman_ur','en')),
  job_title TEXT,
  readiness_status TEXT NOT NULL DEFAULT 'in_training'
    CHECK (readiness_status IN ('in_training','suggested_ready','ready','needs_more_training')),
  is_sample BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('typed','upload')),
  s3_key TEXT,
  raw_text TEXT NOT NULL,
  is_sample BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE policy_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id UUID REFERENCES policies(id) ON DELETE CASCADE,
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  chunk_index INT NOT NULL DEFAULT 0,
  content TEXT NOT NULL,
  embedding vector(1024) NOT NULL
);
CREATE INDEX policy_chunks_embedding_idx ON policy_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX policy_chunks_business_idx ON policy_chunks (business_id);

CREATE TABLE scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  situation_ur TEXT NOT NULL,
  persona JSONB NOT NULL,
  expected_behaviour JSONB NOT NULL,
  policy_quotes JSONB NOT NULL DEFAULT '[]',
  policy_refs UUID[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending_approval'
    CHECK (status IN ('pending_approval','approved','rejected')),
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  is_sample BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX scenarios_business_status_idx ON scenarios (business_id, status);

CREATE TABLE training_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario_id UUID REFERENCES scenarios(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('urdu_roleplay','english_practice')),
  input_mode TEXT NOT NULL DEFAULT 'text' CHECK (input_mode IN ('text','voice')),
  language TEXT NOT NULL DEFAULT 'roman_ur' CHECK (language IN ('ur','roman_ur','en')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','evaluated')),
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ
);
CREATE INDEX training_sessions_employee_idx ON training_sessions (employee_id);

CREATE TABLE session_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES training_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('ai','employee')),
  display_text TEXT NOT NULL,
  speak_text TEXT,
  transcript_raw TEXT,
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);
CREATE INDEX session_messages_session_idx ON session_messages (session_id, created_at);

CREATE TABLE evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID UNIQUE REFERENCES training_sessions(id) ON DELETE CASCADE,
  overall_score INT NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  rubric JSONB NOT NULL,
  strengths JSONB NOT NULL,
  improvements JSONB NOT NULL,
  better_reply_example TEXT NOT NULL,
  policy_violations JSONB NOT NULL DEFAULT '[]',
  english_feedback JSONB,
  readiness_suggestion TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Session store (same shape connect-pg-simple expects); created here so it works on read-only images too.
CREATE TABLE IF NOT EXISTS "session" (
  "sid" varchar NOT NULL COLLATE "default" PRIMARY KEY,
  "sess" json NOT NULL,
  "expire" timestamp(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");
