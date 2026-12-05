# AGENTS.md

Guide for AI coding agents (Claude, Codex, Cursor, Gemini…) working on Sentinelle.

**Read in this order. It saves tokens: no need to scan the repo.**
1. `docs/CODEMAP.md`: where everything is, commands, recipes, house rules.
2. `CLAUDE.md` (French): product decisions, features, demo accounts, deployment.
3. `docs/DATABASE.md`: schema, RLS, security, GDPR, known gaps. Only read it if you touch the database.

Essentials:
- Stack: Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind 4, Supabase (Postgres + RLS), Zod, Claude.
- The UI copy is in **French**. Keep the tone simple, without jargon.
- Before committing, run `pnpm exec tsc --noEmit -p .` and `pnpm exec eslint <changed paths>`.
- Commit only your own files, then run `git push origin sentinelle-mvp:main`. Other agents work in the same folder.
- Never commit `.env*` files. Never print secrets. Ask the user before touching the online database or production.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
