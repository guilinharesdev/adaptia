-- schema.sql — AdaptIA · PostgreSQL
-- Executado automaticamente pelo server.py na inicialização (idempotente).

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

CREATE TABLE IF NOT EXISTS auth_tokens (
  token      TEXT PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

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
