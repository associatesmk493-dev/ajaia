# Draftroom: Ajaia AI-Native Full Stack Developer Assignment

**Candidate:** Tushar Bali

A lightweight collaborative document editor: create, format, import and share documents.

## Links

| Item | Link |
| --- | --- |
| Source code | https://github.com/associatesmk493-dev/ajaia |
| Live deployment | https://ajaia-ashy-ten.vercel.app |
| Walkthrough video | [add video link] |

## Test accounts

Password for all: `demo1234`

| Email | Name |
| --- | --- |
| alice@example.com | Alice |
| bob@example.com | Bob |
| carol@example.com | Carol |

To try sharing: sign in as Alice, open a document, click **Share** and add `bob@example.com`. Then sign in as Bob in a private window. The document is under **Shared with me**.

## What works

- Create, rename, edit, delete and reopen documents, with autosave and a visible save state
- Bold, italic, underline, three heading levels, bulleted and numbered lists, undo and redo
- Import `.txt`, `.md` or `.docx` (up to 1 MB) as a new editable document
- Owner can share as viewer or editor, change the role, or revoke access
- Owned and shared documents are listed separately
- Content and formatting persist in Postgres
- Validation and clear error messages; stale saves are rejected instead of overwriting newer work
- Automated API tests

## Run locally

Requires Node.js 20.19 or newer. No database install is needed.

```
npm install
npm run dev
```

Open http://localhost:5173. Run the tests with `npm test`.

## Architecture

- **Client:** React and TipTap, built with Vite
- **Server:** Express JSON API that also serves the built client
- **Storage:** Postgres (Supabase when `DATABASE_URL` is set, embedded PGlite locally and in tests)
- **Tables:** users, documents and shares (document, user, role)

Priorities:

1. **An editing flow that does not lose work.** Saves run one at a time and carry a version number. A stale write is rejected.
2. **Access rules in one place.** Every document route resolves the user's role the same way. No access returns 404.
3. **Safe stored content.** HTML is sanitised on the server, including imported files.
4. **Easy review.** Seeded accounts and no paid services.

Tradeoffs: content is stored as HTML, which is simple to import and sanitise but would need to change for real-time editing. Sign-in uses seeded users and signed cookies, with no sign-up or rate limiting. Tables are created on startup instead of through migrations.

## AI workflow

- **Tool:** [tool name]
- **Where it sped up work:** the assistant wrote most of the first implementation (API, database schema, UI, autosave, file import, tests and documentation).
- **What I changed or rejected:** [add your own changes]
- **How it was verified:** automated API tests for permissions, persistence, sanitising, version conflicts and import; browser checks of sign-in, editing, formatting, reload, import and sharing. [add your own checks]

## Not built

Real-time co-editing, sign-up and password reset, comments, version history, export, images and tables.

## Next 2 to 4 hours

Live presence and co-editing (Yjs), version history, Markdown export, login rate limiting and browser end-to-end tests.
