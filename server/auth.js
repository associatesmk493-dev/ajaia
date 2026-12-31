import express from 'express';
import { verifyPassword } from './db.js';
import { HttpError } from './errors.js';

const COOKIE = 'session';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function authRouter(db, { secureCookies }) {
  const router = express.Router();
  const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: secureCookies, signed: true };

  router.post('/login', async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const { rows: [user] } = await db.query('SELECT * FROM draftroom_users WHERE email = $1', [email]);
    if (!user || !verifyPassword(password, user.password_hash)) {
      throw new HttpError(401, 'Wrong email or password.');
    }
    res.cookie(COOKIE, String(user.id), { ...cookieOptions, maxAge: MAX_AGE_MS });
    res.json({ id: user.id, email: user.email, name: user.name });
  });

  router.post('/logout', (req, res) => {
    res.clearCookie(COOKIE, cookieOptions);
    res.status(204).end();
  });

  router.get('/me', requireUser(db), (req, res) => res.json(req.user));

  return router;
}

export function requireUser(db) {
  return async (req, res, next) => {
    const id = Number(req.signedCookies?.[COOKIE]);
    const { rows: [user] } = id
      ? await db.query('SELECT id, email, name FROM draftroom_users WHERE id = $1', [id])
      : { rows: [] };
    if (!user) throw new HttpError(401, 'Please sign in.');
    req.user = user;
    next();
  };
}
