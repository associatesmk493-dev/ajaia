# Architecture note

## Shape

- **Client:** React + TipTap, built with Vite
- **Server:** Express JSON API that also serves the built client
- **Storage:** Postgres. Hosted in deployment, embedded (PGlite) locally and in tests, so the same SQL runs everywhere.

Tables: `users`, `documents`, `shares (document_id, user_id, role)`.

## What I prioritised

1. **An editing flow that does not lose work.** Autosave runs one request at a time, shows its state, warns before the tab closes, and each save carries a version number. A stale write gets a 409.
2. **Access rules in one place.** Every document route goes through one lookup that resolves the user's role. No access returns 404, so ids cannot be probed.
3. **Safe stored content.** Content is kept as HTML and sanitised on the server to the tags the editor supports. Imported files go through the same filter.
4. **Easy review.** Seeded accounts, one start command, no paid services.

## Tradeoffs

- **HTML rather than editor JSON:** simple to import into and sanitise. Real-time collaboration would need a different format.
- **Optimistic locking rather than live co-editing:** two editors cannot silently overwrite each other, but the second one has to reload.
- **Seeded users and signed cookies rather than full auth:** enough to show sharing. There is no rate limiting or server-side session revocation.
- **Schema created on startup rather than migrations:** fine at this size.
