# Sentinelle — Code map (for AI agents and new developers)

> Read this first. It tells you **where things are** so you don't have to scan the repo.
> Product and decisions: `CLAUDE.md` (French). Database, security, GDPR: `docs/DATABASE.md`.
> Up to date as of 2026-12-08 (migrations 0001–0024, 0026–0032). Feature list: `docs/FEATURES.md`. Account security: `docs/SECURITE-COMPTES.md`.
> **V1**: the hackathon demo (simulated office, guided tour, demo accounts, fictional data, `DEMO_MODE`) was removed from `main`. It is archived in the branch `archive/demo-hackathon` (tag `demo-hackathon-final`). `main` only contains what really works.

## 1. In one paragraph
Next.js 16 (App Router, Server Actions) + Supabase (Postgres with RLS, Auth, Realtime) + Claude for plain-language explanations.
Sentinelle is a **trust registry of companies** with anti-fraud (fake IBAN change, CEO fraud, phishing) for French SMEs.
Data comes in (mail, bank, invoices, CRM/HR connectors). It is published on an **event bus**, analysed by an **orchestrator**:
**tools observe → rules judge (deterministic score) → the LLM only explains**. An alert is then routed to the right people.
A partner can be asked to confirm ("is this really your IBAN?") through the **Sentinelle network**.
UI and copy are in **French**.

## 2. Commands
```bash
pnpm db:start && pnpm db:reset && pnpm dev                # local stack (Docker), empty database
pnpm exec supabase migration up                          # apply new migrations locally
pnpm db:types                                            # regenerate src/lib/supabase/database.types.ts
pnpm exec tsc --noEmit -p . && pnpm exec eslint <paths>   # check before committing (CI runs `pnpm typecheck`, `pnpm lint`, `pnpm test`)
pnpm exec supabase db push --remote=fqnjlomktphrkcjacxue # shared DEV DB (sentinelle-dev)
# Real instance: https://sentinelle-reel.vercel.app — see CLAUDE.md « Mise en ligne » for its variables and deploy command
git push origin sentinelle-mvp:main                      # repo: Morgan-Reichert-stu/sentinelle (private)
```
Local mail (login codes): Mailpit at http://localhost:54324.

## 3. Where is what

### `src/app` — routes
| Path | What |
|---|---|
| `(app)/` | The console (requires login). `layout.tsx` = shell (top bar, sidebar, mobile tab bar, `ApprovalProvider`). `template.tsx` = page fade-in. |
| `(app)/page.tsx` | Home: resilience score, next actions, protected money, weekly summary. |
| `(app)/a-traiter` | Single inbox: alerts, requests, impersonations, look-alike domains, certified IBAN changes. |
| `(app)/alerts/[id]`, `alerts/actions.ts` | Alert detail and resolution (fraud / legit). |
| `(app)/partenaires` | Third parties (suppliers and customers), network status, invitations. |
| `(app)/annuaire` | Company directory (Sirene import + network members). |
| `(app)/reseau/*` | "Mon entreprise": certification (4 steps: SIREN, DNS TXT domain, IBAN attested by the bank, director at the RNE + identity attested by a partner), public page, badge, received requests. `reseau/actions.ts` holds the certification server actions. |
| `(app)/protection/*` | Threat base, look-alike domains, trainings, KPIs. |
| `(app)/portefeuille` | Partner space (accountant, insurer, bank): application status (pending / info requested / approved), enrol a client (SIREN + attestations, bank IBAN), resend invitation, aggregates only. |
| `(app)/settings/*` | Settings: API keys (`settings/api`), team and HR (`settings/equipe`), account security: TOTP, devices (`settings/securite`). |
| `(app)/rules` | Detection rules and vigilance level. |
| `(app)/connectors` | Connector catalogue: only the FEC import and the API are available; direct connections are listed as « Bientôt ». |
| `(app)/import` | FEC import: parsed **in the browser** (`fec-import.tsx`, only 401 suppliers + payment dates/amounts are sent), `actions.ts` `importFec` (match by `external_refs` provider `fec` > normalized name, else create; payments into `bank_transactions` labelled `FEC · Règlement`, idempotent) and `inviteSuppliers` (bulk network invitations, sent by mail, links also shown). |
| `(app)/alerts/[id]/preuves`, `api/evidence/[alertId]`, `api/evidence/journal` | Evidence pack (printable/PDF, CSV, JSON, SHA-256 fingerprint, audited) and CSV alert journal. Logic: `src/core/evidence/evidence.ts`. |
| `(app)/urgence` | "I paid a fraudster" emergency flow (countdown, checklist, pre-filled dossier). |
| `newsletter/` | Public monthly newsletter (network attack stats + tips), subscribe/unsubscribe. Logic in `src/core/newsletter/`. |
| `auth/callback` | OAuth return (Google, Microsoft, later ProConnect): professional email only. |
| `(app)/verifier` | Mobile "Verify" screen: paste an IBAN, email, phone or domain and get a verdict. |
| `(app)/valider` | Phone screen to approve sensitive actions (2-digit number matching). |
| `(auth)/login`, `(auth)/actions.ts` | Email OTP login (6 digits, professional email only, `src/lib/pro-email.ts`). |
| `(auth)/signup`, `signup/actions.ts` | **V1: companies cannot sign up alone.** `/signup` « Mon entreprise veut être protégée »: how partner enrolment works + waitlist (`waitlist_requests`). `/signup/partenaire`: partner application (SIREN, kind, Ordre / ORIAS / REGAFI number, contact, email code) → `partner_status = 'pending'`. |
| `rejoindre/client/[token]` | Client activation from the partner's link: 6-digit code sent only to the address given by the partner, terms + partner access consent, lands certified in `/reseau/certification`. |
| `(auth)/login/2fa` | TOTP code when two-factor auth is on. |
| `onboarding/`, `appareil/[token]`, `confirmer/[token]` | Account without a company (explains how to get one, no self-creation); trusted phone by QR code (started from Réglages > Sécurité); partner confirmation without an account. |
| `v/[slug]` | Public official company page. `rejoindre/[token]` is the public invitation link. |
| `badge.js`, `api/badge/[slug]` | Embeddable "verified company" badge. |
| `api/v1/*` | Public API (key `stl_live_…`): `events` (pivot format), `webhooks/[connector]` (no connector registered yet), `checks`. |
| `api/cron/recover-events` | Scheduled re-run of stuck analyses (all companies). Needs `CRON_SECRET` (`Authorization: Bearer …`), else 404. Scheduled in `vercel.json`. |
| `api/lookup/[kind]`, `api/try` | Public autocomplete (`company`, `address`, `vat`) and the public "try it" check; rate limited in the database (`rate_limits`). |
| `site/`, `comment-ca-marche/`, `connecteurs/`, `securite/`, `observatoire/`, `partenaires-reseau/`, `equipe/`, `questions/`, `nouveautes/`, `accessibilite/`, `mentions-legales/`, `confidentialite/`, `conditions/` | Public website. **No fictional data** here (CLAUDE.md). |
| `not-found.tsx`, `error.tsx`, `global-error.tsx`, `(app)/error.tsx` | French 404 and error pages (the proxy rewrites the old demo paths `/demo`, `/visite`, `/v2` to the 404). `(app)/error.tsx` keeps the console menu around an error. |
| `../instrumentation.ts` | `onRequestError`: logs each server error as one JSON line (route, digest shown to the user; no body, headers or cookies). |

### `src/ai` — analysis engine
| File | Role |
|---|---|
| `orchestrator/orchestrator.ts` | Receives events, runs the tools, scores, creates and routes the alert (including `amountAtStake`). |
| `tools/*.ts` + `tools/index.ts` | **Tools** (observe only, return signals): sender, domain age (RDAP), message, IBAN, calendar, network, profile, reputation, legal notices (BODACC). The order in `index.ts` matters. |
| `rules/defaults.ts`, `rules/engine.ts` | 34 rules (code, weight, dimension). Each company can override them (`rules` table). |
| `scoring.ts` | Deterministic score: `max(1−(1−0.6N)(1−0.4P)(1−0.4E), reputation)`. |
| `vigilance.ts` | Thresholds: Relaxed 55, Balanced 40, Strict 25 (`organizations.alert_threshold`). |
| `core/context.ts` | Read-only data access for the AI, scoped to one company. |
| `core/store.ts` | Writes done by the AI (investigations, steps, alerts). Never business data. |
| `core/llm.ts` | Claude client, with a fallback text when there is no key. |

### `src/core` — business logic (server only)
| Folder or file | Role |
|---|---|
| `auth/session.ts`, `auth/permissions.ts` | `getSession()` and `requirePermission()`: **always start a server action with one of these**. 6 roles. |
| `auth/approvals.ts`, `auth/approval-actions.ts` | Phone approval of sensitive actions. Call `consumeApproval()` in the action and use `<ActionForm approval="…">` on the client. |
| `events/bus.ts`, `events/catalog.ts`, `events/recovery.ts`, `events/unfinished.ts` | Event bus: **analysis triggers** go through it. Every run first claims the event atomically (`update … where status = 'pending'` → `processing` in `bus.ts`; recovery claims straight to `processing` with its `_recovery.at` marker), so an event is never analysed twice in parallel. `recovery.ts` re-runs events stuck `pending` (> 2 min) or `processing` (> 10 min), and events the orchestrator marked `failed` (exception, < 24 h old), at most 2 times in total, then leaves them `failed` for good. `unfinished.ts` lists `failed` events and events stuck > 15 min (last 30 days, one per situation, none if an alert exists or a later analysis of the same entity succeeded) for À traiter, and `dismissUnfinishedAnalysis` closes one (« J'ai vérifié »). Before a re-run it closes the event's investigations left `running` and skips the re-run if an alert already exists (no duplicate alert). It runs once after each new event of the same company, and from the cron route `api/cron/recover-events`. |
| `integrations/` | Connectors: the `Connector.toPivot` contract, the Zod pivot model (`pivot.ts`), idempotent ingestion (`ingest.ts`), API keys, instant checks (`checks.ts`). Tool-specific connectors go in `connectors/` (none yet). |
| `network/` | Network: certification levels, channels (domain / IBAN / contact hashes), invitations (mail: `invitation-mail.ts`), verification requests (partner without an account: one-time link by mail, `guest-verification.ts`), outcomes, trust rules (`trust-rules.ts`). |
| `partners/portfolio.ts`, `partners/enrolment.ts` | Partner space (aggregates only) and V1 enrolment: partner application, client enrolment with attestation (org created invisible until activation), invitation mail, client activation. |
| `staff/partners.ts` | Staff review of partner applications (`/admin/partenaires`: approve with fresh TOTP, refuse with reason, ask for information; staff log + mail) and waitlist (`/admin/liste-attente`, CSV export). |
| `protection/` | Threat base, look-alikes (`lookalike.ts`: received mails + real DNS lookups), certified IBAN changes, KPIs, `savings.ts` (protected money, weekly summary: counts with `head`, sums paged by 1,000 rows since PostgREST caps each response). |
| `lookups/` | Public APIs with a timeout and cache: company search, address (IGN), VAT/VIES, domain age (RDAP), BODACC, **RNE directors** (`representatives.ts`). No simulated answer: an unavailable service is said, never invented. |
| `verify/quick-check.ts` | Engine behind the "Verify" screen. |
| `team/` | Alert routing (categories, recipients, absent people replaced by their manager). |
| `badge/badge.ts`, `directory/`, `training/`, `inbox.ts`, `resilience.ts` | Badge, directory, trainings, unified inbox, resilience score (counts only, no full table loads). |
| `security/` | Database rate limits (`rate-limit.ts`, table `rate_limits`, atomic `hit_rate_limit`), client IP, Turnstile CAPTCHA, TOTP (`strong-auth.ts`), devices, mailer (Brevo / SMTP / Mailpit), phone link. |
| `account/verified.ts`, `assistant/`, `guide/`, `site/` | Verified identity gate, in-app assistant (rules, closed page list), guide sheets, public fraud stats. |
| `audit/log.ts` | `audit()`: log every sensitive action. Never put a secret or a full IBAN in it. |

### `src/components`, `src/lib`
- `components/ui/index.tsx`: shared primitives (`Badge`, `Button`, `PageHeader`, `cn`…). `components/network/action-form.tsx`: a form wired to a server action, with toasts and an optional phone approval.
- `components/forms/`: `Autocomplete`, `IbanInput`, `PhoneInput`, `AddressInput`, `EmailTypoHint`. `lib/smart-fields.ts`: pure IBAN, phone and email helpers.
- `components/layout/`: top bar, sidebar, mobile tab bar, ⌘K palette. `components/approval/`: phone approval UI.
- `lib/supabase/`: `server.ts` (user session, **RLS applies**), `admin.ts` (service_role, **server only, bypasses RLS: always filter by `organization_id`**), `client.ts` (browser).
- `lib/env.ts`: validated environment variables (read them through `env`, not `process.env`). `INVESTIGATION_STEP_DELAY_MS` defaults to 0. `lib/iban.ts`: IBAN checksum and formatting.
- `src/proxy.ts`: session refresh and login redirect. Public paths that never need a session (`SESSIONLESS_PATHS`: website, guide, badge, `/api/lookup`, `/api/v1`…) skip the Supabase Auth call; the other paths use `auth.getClaims()` (local JWT check with asymmetric signing keys, falls back to `getUser()` otherwise). Optimistic only: real authorization is `getSession()` + RLS.

### Other
- `supabase/migrations/` (0001 → 0032; 0032 = V1 enrolment: `waitlist_requests`, partner application fields, attestation fields, `create_organization` dropped; check `ls supabase/migrations` and take the next free number), `supabase/templates/magic_link.html`.
- `.github/workflows/ci.yml`: types + lint + unit tests (`pnpm test`, Vitest, `tests/`) on every push and pull request (no secrets, no build).
- `scripts/import-sirene.ts` (`pnpm directory:import`), `scripts/route-alerts.ts` (`pnpm alerts:route`), `scripts/shield-blocklist.ts` (`pnpm shield:blocklist`), `scripts/make-icons.ts`.
- `docs/DATABASE.md` (schema, RLS, GDPR, pre-production gaps) and `docs/sentinelle-point-etape.pdf` (status report).

**TPE mode**: `src/core/simple-mode.ts` (`getSimpleMode()`): companies with fewer than 10 active members see essentials first; advanced settings are folded into "Réglages avancés" sections. Never remove a feature for TPE: fold it.

## 4. Recipes
- **New page**: `src/app/(app)/<route>/page.tsx` (server component) and `actions.ts` (`"use server"`, Zod validation, `requirePermission`, `audit`, `revalidatePath`). Add it to the menu in `src/core/modules/registry.ts`.
- **New rule**: add it to `src/ai/rules/defaults.ts`, emit its `code` from a tool, add an example in `src/app/(app)/rules/examples.ts`.
- **New tool**: a `Tool` in `src/ai/tools/`, registered in `tools/index.ts`. It must stay read-only and never throw: return `[]` instead.
- **New connector**: implement `Connector` (`toPivot`) in `src/core/integrations/connectors/`, then register it in `integrations/registry.ts`.
- **Schema change**: add a new migration, run `migration up`, then `pnpm db:types`. Add RLS policies (`is_org_member`, `has_org_role`).
- **Sensitive action**: add an entry to `APPROVAL_ACTIONS`, call `consumeApproval()` at the start of the action, and set `approval="…"` on the form.

## 5. Rules of the house (do not break)
1. **Alert, never block.** The LLM can neither lower a score nor decide on its own.
1b. **Module boundaries**: analysis triggers go through the event bus. A module may import **read** functions of another module; cross-domain **side effects** (create an alert elsewhere, notify) should go through an event.
2. Every server action checks permissions. Every DB access is scoped to the company (RLS or an explicit `organization_id`).
3. No secret, full IBAN or personal data in logs or the audit trail. No plain-text threat list, and never reveal who reported something.
4. **Nothing simulated, nothing fictional.** A feature without a real implementation (SMS, postal code, remote ID check, bank connection, SIM swap, URSSAF check…) is not shown in the UI; it can be listed as « en construction » on the public pages only.
5. Never imitate a real brand.
6. Commit only your own files, then `git push origin sentinelle-mvp:main`. Several AI sessions work in the same folder.
7. Before `pnpm build`, stop any `next start` running on the same folder.

## 6. Known gaps (do not "fix" without asking)
- FEC import and the "first look" after signup are not built yet (planned).
- Plain SHA-256 hashes in the threat base, no EU region guarantee: see `docs/DATABASE.md` §9.
- Public API cache (`lookups/cache.ts`) and the badge rate limit are **in memory, per server instance** (deduplicated in-flight calls). Before large scale: shared cache (Postgres table or Redis).
- Event recovery: after each new event of the same company, and by `GET /api/cron/recover-events`. `vercel.json` runs it once a day (Vercel Hobby limit); on a Pro plan set `*/5 * * * *`. `CRON_SECRET` must be set on Vercel. So a quiet company can wait up to 24 h for a re-run: meanwhile the situation shows in À traiter as « Analyse non aboutie » (`getUnfinishedAnalyses` in `src/core/events/unfinished.ts`, to be called by `getInbox` in `src/core/inbox.ts`; check with grep that it is wired).
- Look-alike domain scan runs inside the user request (bounded: 60 variants, 10 DNS lookups at a time); move to a scheduled job before production.
- No error monitoring service (Sentry or equivalent) yet: `src/instrumentation.ts` only logs server errors to the host logs.
- No Anthropic key in production, so alert explanations use the fallback text.
