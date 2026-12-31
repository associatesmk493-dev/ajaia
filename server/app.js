import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import { authRouter, requireUser } from './auth.js';
import { documentsRouter } from './documents.js';
import { HttpError } from './errors.js';

export function createApp({ db, sessionSecret, secureCookies = false, staticDir }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser(sessionSecret));

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRouter(db, { secureCookies }));
  app.use('/api/documents', requireUser(db), documentsRouter(db));
  app.use('/api', () => {
    throw new HttpError(404, 'Not found.');
  });

  if (staticDir && fs.existsSync(path.join(staticDir, 'index.html'))) {
    app.use(express.static(staticDir));
  }

  app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File must be 1 MB or smaller.' });
    const status = err.status ?? 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side.' : err.message });
  });

  return app;
}
