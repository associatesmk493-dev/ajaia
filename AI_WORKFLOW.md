# AI workflow note

## Tools

AI coding assistant: [tool name]

## Where it sped up work

The assistant wrote most of the first implementation: API, database schema, React UI, autosave, file import, tests and these documents. This left time for checking behaviour and deciding scope.

## Decisions and changes to AI output

- Chose Postgres with an embedded local version over a local file database, because free hosts often wipe local disks.
- Chose version-checked saves over real-time co-editing to fit the timebox.
- [Add the changes you made or rejected after your own review]

## Verification

- Automated API tests for sharing permissions, persistence, sanitising, version conflicts and import.
- Manual browser checks: sign in, create, rename, format, reload, share as view only, open as the second user, and import a Markdown file.
- [Add your own checks]
