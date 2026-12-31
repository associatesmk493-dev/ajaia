import crypto from 'node:crypto';
import express from 'express';
import multer from 'multer';
import { cleanHtml, fileToDocument } from './content.js';
import { HttpError } from './errors.js';

const MAX_UPLOAD_BYTES = 1024 * 1024;
const MAX_CONTENT_CHARS = 1_000_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseTitle(value) {
  if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, 'Title cannot be empty.');
  if (value.trim().length > 200) throw new HttpError(400, 'Title must be 200 characters or fewer.');
  return value.trim();
}

function parseContent(value) {
  if (typeof value !== 'string') throw new HttpError(400, 'Content must be a string.');
  if (value.length > MAX_CONTENT_CHARS) throw new HttpError(413, 'Document is too large.');
  return cleanHtml(value);
}

export function documentsRouter(db) {
  const router = express.Router();
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } });

  // Single place that decides who can see a document. A user with no access
  // gets 404, so document ids cannot be probed.
  async function loadDocument(id, userId) {
    if (!UUID.test(id)) throw new HttpError(404, 'Document not found.');
    const { rows: [doc] } = await db.query(
      `SELECT d.id, d.title, d.content, d.version, d.updated_at, d.owner_id, u.name AS owner_name,
              CASE WHEN d.owner_id = $2 THEN 'owner' ELSE s.role END AS role
         FROM draftroom_documents d
         JOIN draftroom_users u ON u.id = d.owner_id
         LEFT JOIN draftroom_shares s ON s.document_id = d.id AND s.user_id = $2
        WHERE d.id = $1`,
      [id, userId],
    );
    if (!doc || !doc.role) throw new HttpError(404, 'Document not found.');
    return doc;
  }

  async function requireOwner(id, userId) {
    const doc = await loadDocument(id, userId);
    if (doc.role !== 'owner') throw new HttpError(403, 'Only the owner can do that.');
    return doc;
  }

  async function insertDocument(ownerId, title, content) {
    const id = crypto.randomUUID();
    await db.query('INSERT INTO draftroom_documents (id, owner_id, title, content) VALUES ($1, $2, $3, $4)', [
      id, ownerId, title, content,
    ]);
    return loadDocument(id, ownerId);
  }

  router.get('/', async (req, res) => {
    const { rows } = await db.query(
      `SELECT d.id, d.title, d.updated_at, u.name AS owner_name,
              CASE WHEN d.owner_id = $1 THEN 'owner' ELSE s.role END AS role
         FROM draftroom_documents d
         JOIN draftroom_users u ON u.id = d.owner_id
         LEFT JOIN draftroom_shares s ON s.document_id = d.id AND s.user_id = $1
        WHERE d.owner_id = $1 OR s.user_id = $1
        ORDER BY d.updated_at DESC`,
      [req.user.id],
    );
    res.json(rows);
  });

  router.post('/', async (req, res) => {
    const title = req.body?.title === undefined ? 'Untitled document' : parseTitle(req.body.title);
    res.status(201).json(await insertDocument(req.user.id, title, ''));
  });

  router.post('/import', upload.single('file'), async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Choose a file to import.');
    const { title, content } = await fileToDocument(req.file);
    if (content.length > MAX_CONTENT_CHARS) throw new HttpError(413, 'Document is too large.');
    res.status(201).json(await insertDocument(req.user.id, title, content));
  });

  router.get('/:id', async (req, res) => {
    res.json(await loadDocument(req.params.id, req.user.id));
  });

  // Saves carry the version the client last saw, so a stale tab or a second
  // editor gets a 409 instead of silently overwriting newer work.
  router.patch('/:id', async (req, res) => {
    const doc = await loadDocument(req.params.id, req.user.id);
    if (doc.role === 'viewer') throw new HttpError(403, 'You have view-only access.');

    const { title, content, version } = req.body ?? {};
    if (!Number.isInteger(version)) throw new HttpError(400, 'Version is required.');
    if (title === undefined && content === undefined) throw new HttpError(400, 'Nothing to save.');

    const { rows: [saved] } = await db.query(
      `UPDATE draftroom_documents
          SET title = COALESCE($3, title), content = COALESCE($4, content),
              version = version + 1, updated_at = now()
        WHERE id = $1 AND version = $2
        RETURNING version, updated_at`,
      [
        doc.id,
        version,
        title === undefined ? null : parseTitle(title),
        content === undefined ? null : parseContent(content),
      ],
    );
    if (!saved) throw new HttpError(409, 'This document was changed elsewhere. Reload to get the latest version.');
    res.json(saved);
  });

  router.delete('/:id', async (req, res) => {
    const doc = await requireOwner(req.params.id, req.user.id);
    await db.query('DELETE FROM draftroom_documents WHERE id = $1', [doc.id]);
    res.status(204).end();
  });

  router.get('/:id/shares', async (req, res) => {
    const doc = await requireOwner(req.params.id, req.user.id);
    const { rows } = await db.query(
      `SELECT u.id AS user_id, u.name, u.email, s.role
         FROM draftroom_shares s JOIN draftroom_users u ON u.id = s.user_id
        WHERE s.document_id = $1 ORDER BY u.name`,
      [doc.id],
    );
    res.json(rows);
  });

  router.put('/:id/shares', async (req, res) => {
    const doc = await requireOwner(req.params.id, req.user.id);
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const role = req.body?.role;
    if (!['viewer', 'editor'].includes(role)) throw new HttpError(400, 'Role must be viewer or editor.');
    const { rows: [user] } = await db.query('SELECT id, name, email FROM draftroom_users WHERE email = $1', [email]);
    if (!user) throw new HttpError(404, 'No user with that email.');
    if (user.id === doc.owner_id) throw new HttpError(400, 'You already own this document.');
    await db.query(
      `INSERT INTO draftroom_shares (document_id, user_id, role) VALUES ($1, $2, $3)
       ON CONFLICT (document_id, user_id) DO UPDATE SET role = EXCLUDED.role`,
      [doc.id, user.id, role],
    );
    res.json({ user_id: user.id, name: user.name, email: user.email, role });
  });

  router.delete('/:id/shares/:userId', async (req, res) => {
    const doc = await requireOwner(req.params.id, req.user.id);
    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId)) throw new HttpError(400, 'Invalid user.');
    await db.query('DELETE FROM draftroom_shares WHERE document_id = $1 AND user_id = $2', [doc.id, userId]);
    res.status(204).end();
  });

  return router;
}
