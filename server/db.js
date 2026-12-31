import crypto from 'node:crypto';
import fs from 'node:fs';

const SCHEMA = `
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
`;

// Demo accounts for reviewers. These are intentionally public.
export const DEMO_PASSWORD = 'demo1234';
const DEMO_USERS = [
  ['alice@example.com', 'Alice'],
  ['bob@example.com', 'Bob'],
  ['carol@example.com', 'Carol'],
];

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(password, salt, 32).toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const [salt] = stored.split(':');
  return crypto.timingSafeEqual(Buffer.from(hashPassword(password, salt)), Buffer.from(stored));
}

async function connect({ url, dataDir }) {
  if (url) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({
      connectionString: url,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false },
      max: 5,
    });
    pool.on('error', (err) => console.error('Idle database connection lost:', err.message));
    return {
      query: (sql, params) => pool.query(sql, params),
      exec: (sql) => pool.query(sql),
      close: () => pool.end(),
    };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  if (dataDir) fs.mkdirSync(dataDir, { recursive: true });
  return new PGlite(dataDir);
}

export async function createDb(options = {}) {
  const db = await connect(options);
  await db.exec(SCHEMA);
  for (const [email, name] of DEMO_USERS) {
    await db.query(
      `INSERT INTO draftroom_users (email, name, password_hash) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING`,
      [email, name, hashPassword(DEMO_PASSWORD)],
    );
  }
  return db;
}
