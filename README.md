# Draftroom

A lightweight collaborative document editor: create, format, import and share documents.

## Run locally

Requires Node.js 20.19 or newer. No database install is needed.

```
npm install
npm run dev
```

Open http://localhost:5173.

Production-style run (one server for API and UI):

```
npm install
npm run build
npm start
```

Open http://localhost:3001.

## Demo accounts

Password for all: `demo1234`

| Email | Name |
| --- | --- |
| alice@example.com | Alice |
| bob@example.com | Bob |
| carol@example.com | Carol |

## Trying the sharing flow

1. Sign in as Alice, create a document and type something.
2. Click **Share**, enter `bob@example.com`, choose *View only* or *Can edit*.
3. In a private window, sign in as Bob. The document is under **Shared with me**.

## Features

- Create, rename, edit, delete; autosave with a visible save state
- Bold, italic, underline, three heading levels, bulleted and numbered lists, undo/redo
- Import `.txt`, `.md` or `.docx` (up to 1 MB) as a new document. Images are not imported. Samples of all three types are in `sample-files/`.
- Owner can share as viewer or editor, change the role, or revoke access
- Stale saves are rejected instead of overwriting newer work

## Tests

```
npm test
```

API tests run against an in-memory Postgres and cover access control, formatting persistence, HTML sanitising, version conflicts and file import.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. If unset, data is stored in `data/`. |
| `SESSION_SECRET` | Required when `NODE_ENV=production`. |
| `PORT` | Defaults to 3001. |

Locally these can go in a `.env` file (see `.env.example`). `supabase.sql` contains the table definitions if you prefer to create them by hand.

## Deploy (Vercel + Supabase Postgres)

1. In Supabase, open **Connect** and copy the **Session pooler** connection string.
2. Run `npx vercel login`, then `npx vercel` in this folder.
3. In the Vercel project, under **Settings > Environment Variables**, add `DATABASE_URL` and `SESSION_SECRET` (a long random value).
4. Run `npx vercel --prod`.

Tables and demo users are created on first request. `vercel.json` runs the API in Dublin; change `regions` to match your database.

## Scope

**Not included:** real-time co-editing, sign-up and password reset, comments, version history, export, images and tables.

**Next with another 2-4 hours:** live presence and co-editing (Yjs), version history, Markdown export, login rate limiting, and browser end-to-end tests.
