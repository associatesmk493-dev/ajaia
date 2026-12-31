import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createDb } from './db.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  process.loadEnvFile(path.join(root, '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}
const production = process.env.NODE_ENV === 'production';
const sessionSecret = process.env.SESSION_SECRET || (production ? null : 'local-dev-only');
if (!sessionSecret) throw new Error('SESSION_SECRET must be set in production.');
if (production && !process.env.DATABASE_URL) {
  console.warn('DATABASE_URL is not set: data is stored on local disk and may be lost on redeploy.');
}

const db = await createDb({ url: process.env.DATABASE_URL, dataDir: path.join(root, 'data', 'pg') });
const app = createApp({ db, sessionSecret, secureCookies: production, staticDir: path.join(root, 'dist') });
const port = Number(process.env.PORT) || 3001;

app.listen(port, () => console.log(`Listening on http://localhost:${port}`));
