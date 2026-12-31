// Vercel serverless entry point. The built client is served by Vercel itself,
// so this only handles /api requests.
import { createApp } from '../server/app.js';
import { createDb } from '../server/db.js';

const { DATABASE_URL, SESSION_SECRET } = process.env;
if (!DATABASE_URL || !SESSION_SECRET) throw new Error('DATABASE_URL and SESSION_SECRET must be set.');

const db = await createDb({ url: DATABASE_URL });

export default createApp({ db, sessionSecret: SESSION_SECRET, secureCookies: true });
