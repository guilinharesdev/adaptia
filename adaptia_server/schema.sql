-- schema.sql — AdaptIA · PostgreSQL
-- Aplicado pelo comando Flask init-db (idempotente).

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  avatar        TEXT NOT NULL DEFAULT '🦊',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- e-mail único sem diferenciar maiúsculas
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lc ON users (LOWER(email));
ALTER TABLE users ADD COLUMN IF NOT EXISTS study_goal TEXT NOT NULL DEFAULT 'ENEM';
ALTER TABLE users ADD COLUMN IF NOT EXISTS daily_goal INTEGER NOT NULL DEFAULT 10;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verified_email TEXT;

CREATE TABLE IF NOT EXISTS admin_accounts (
  user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS account_links (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL,
  email TEXT NOT NULL,
  digest TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (user_id, purpose)
);

CREATE TABLE IF NOT EXISTS essay_results (
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  essay_id   UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  result     JSONB NOT NULL,
  PRIMARY KEY (user_id, essay_id)
);
CREATE INDEX IF NOT EXISTS idx_essay_results_user_date
  ON essay_results (user_id, created_at DESC, essay_id DESC);

CREATE TABLE IF NOT EXISTS auth_tokens (
  token      TEXT PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE auth_tokens ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
DELETE FROM auth_tokens WHERE expires_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_tokens_expiration ON auth_tokens (expires_at);

CREATE TABLE IF NOT EXISTS auth_attempts (
  action       TEXT NOT NULL,
  client_ip    INET NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  attempts     INTEGER NOT NULL,
  PRIMARY KEY (action, client_ip)
);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_window ON auth_attempts (window_start);

-- estado completo do aluno (JSONB) + colunas desnormalizadas p/ ranking rápido
CREATE TABLE IF NOT EXISTS user_states (
  user_id    INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  state      JSONB NOT NULL,
  xp         INT NOT NULL DEFAULT 0,
  level      INT NOT NULL DEFAULT 1,
  streak     INT NOT NULL DEFAULT 0,
  questions  INT NOT NULL DEFAULT 0,
  correct    INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_states_xp ON user_states (xp DESC);

-- Uma linha por sessão concluída. O identificador do cliente permite repetir o envio.
CREATE TABLE IF NOT EXISTS study_sessions (
  user_id       INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id    UUID NOT NULL,
  completed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  result        JSONB NOT NULL,
  PRIMARY KEY (user_id, session_id)
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_date
  ON study_sessions (user_id, completed_at DESC, session_id DESC);

CREATE TABLE IF NOT EXISTS competition_progress (
  user_id   INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  questions INTEGER NOT NULL DEFAULT 0,
  correct   INTEGER NOT NULL DEFAULT 0,
  sessions  INTEGER NOT NULL DEFAULT 0,
  perfect   INTEGER NOT NULL DEFAULT 0,
  mocks     INTEGER NOT NULL DEFAULT 0,
  xp        INTEGER GENERATED ALWAYS AS (questions * 2 + correct * 10) STORED
);
CREATE INDEX IF NOT EXISTS idx_competition_rank
  ON competition_progress (xp DESC, correct DESC, questions DESC, user_id);

CREATE TABLE IF NOT EXISTS competition_questions (
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  bank        TEXT NOT NULL,
  question_id TEXT NOT NULL,
  correct     BOOLEAN NOT NULL,
  PRIMARY KEY (user_id, bank, question_id)
);

CREATE TABLE IF NOT EXISTS competition_days (
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  day     DATE NOT NULL,
  PRIMARY KEY (user_id, day)
);

CREATE TABLE IF NOT EXISTS competition_medals (
  user_id   INTEGER REFERENCES users(id) ON DELETE CASCADE,
  medal_id  TEXT NOT NULL,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, medal_id)
);

CREATE TABLE IF NOT EXISTS competition_daily_xp (
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day       DATE NOT NULL,
  xp        BIGINT NOT NULL,
  questions BIGINT NOT NULL,
  correct   BIGINT NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE INDEX IF NOT EXISTS idx_competition_daily_period ON competition_daily_xp (day);

CREATE TABLE IF NOT EXISTS competition_season_answers (
  season DATE NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bank TEXT NOT NULL,
  question_id TEXT NOT NULL,
  PRIMARY KEY (season, user_id, bank, question_id)
);
