CREATE TABLE IF NOT EXISTS draftroom_users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS draftroom_documents (
  id UUID PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES draftroom_users(id),
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS draftroom_shares (
  document_id UUID NOT NULL REFERENCES draftroom_documents(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES draftroom_users(id),
  role TEXT NOT NULL CHECK (role IN ('viewer', 'editor')),
  PRIMARY KEY (document_id, user_id)
);
-- The app connects as the table owner. This blocks any other role
-- (for example a hosted database's public REST API) from reading rows.
ALTER TABLE draftroom_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE draftroom_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE draftroom_shares ENABLE ROW LEVEL SECURITY;
