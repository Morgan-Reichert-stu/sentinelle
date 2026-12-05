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
