# Sentinelle — Code map (for AI agents and new developers)

> Read this first. It tells you **where things are** so you don't have to scan the repo.
> Product and decisions: `CLAUDE.md` (French). Database, security, GDPR: `docs/DATABASE.md`.
> Up to date as of 2026-12-07 (migrations 0001–0024 and 0026). Feature list: `docs/FEATURES.md`. Account security: `docs/SECURITE-COMPTES.md`.

## 1. In one paragraph
Next.js 16 (App Router, Server Actions) + Supabase (Postgres with RLS, Auth, Realtime) + Claude for plain-language explanations.
Sentinelle is a **trust registry of companies** with anti-fraud (fake IBAN change, CEO fraud, phishing) for French SMEs.
Data comes in (mail, bank, invoices, CRM/HR connectors). It is published on an **event bus**, analysed by an **orchestrator**:
**tools observe → rules judge (deterministic score) → the LLM only explains**. An alert is then routed to the right people.
A partner can be asked to confirm ("is this really your IBAN?") through the **Sentinelle network**.
UI and copy are in **French**.

## 2. Commands
```bash
pnpm db:start && pnpm db:reset && pnpm seed && pnpm dev   # local stack (Docker) + demo data
pnpm exec supabase migration up                          # apply new migrations locally
pnpm db:types                                            # regenerate src/lib/supabase/database.types.ts
pnpm exec tsc --noEmit -p . && pnpm exec eslint <paths>   # check before committing (CI runs `pnpm typecheck`, `pnpm lint`, `pnpm test`)
pnpm exec supabase db push --remote --yes                # online DEMO DB (ask the user first)
pnpm exec supabase db push --remote=fqnjlomktphrkcjacxue # shared DEV DB (sentinelle-dev)
npx vercel@68.6.0 deploy --prod --yes                    # online DEMO instance: https://sentinelle-weld.vercel.app
# Real instance (no demo): https://sentinelle-reel.vercel.app — see CLAUDE.md « Mise en ligne » for its variables
git push origin sentinelle-mvp:main                      # repo: Morgan-Reichert-stu/sentinelle (private)
```
Demo login: type `demo`, `demo 2`, `trr`, `cabinet` or `banque` in the email field (`DEMO_MODE` only).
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
| `(app)/reseau/*` | "Mon entreprise": certification (5 steps), public page, badge, received requests. `reseau/actions.ts` holds the certification server actions. |
| `(app)/protection/*` | Threat base, look-alike domains, trainings, KPIs. |
| `(app)/portefeuille` | Partner space (accountant, insurer, bank): equip clients, aggregates only. |
| `(app)/settings/*` | Settings: API keys (`settings/api`), team and HR (`settings/equipe`), account security: TOTP, devices (`settings/securite`). |
| `(app)/rules` | Detection rules and vigilance level. |
| `(app)/connectors` | Connector catalogue plus the **simulated** add-connector wizard (`connect-wizard.tsx`). |
| `(app)/import` | FEC import: parsed **in the browser** (`fec-import.tsx`, only 401 suppliers + payment dates/amounts are sent), `actions.ts` `importFec` (match by `external_refs` provider `fec` > normalized name, else create; payments into `bank_transactions` labelled `FEC · Règlement`, idempotent) and `inviteSuppliers` (bulk network invitations, links shown in demo). Demo file: `public/demo/FEC-nova-services.txt`. |
| `(app)/alerts/[id]/preuves`, `api/evidence/[alertId]`, `api/evidence/journal` | Evidence pack (printable/PDF, CSV, JSON, SHA-256 fingerprint, audited) and CSV alert journal. Logic: `src/core/evidence/evidence.ts`. |
| `(app)/urgence` | "I paid a fraudster" emergency flow (countdown, checklist, pre-filled dossier). |
| `newsletter/` | Public monthly newsletter (network attack stats + tips), subscribe/unsubscribe. Logic in `src/core/newsletter/`. |
| `auth/callback` | OAuth return (Google, Microsoft, later ProConnect): professional email only. |
| `(app)/verifier` | Mobile "Verify" screen: paste an IBAN, email, phone or domain and get a verdict. |
| `(app)/valider` | Phone screen to approve sensitive actions (2-digit number matching). |
| `(auth)/login`, `(auth)/signup`, `(auth)/actions.ts` | Email OTP login (6 digits, professional email only), signup steps 1-3 (company, person and right to register, email code), demo shortcuts. |
| `(auth)/inscription/verification` | Signup steps 4-6: identity, link with the company, trusted phone. |
| `(auth)/login/2fa` | TOTP code when two-factor auth is on. |
| `onboarding/`, `appareil/[token]`, `delegation/[token]`, `confirmer/[token]` | First steps after signup; trusted phone by QR code; delegation signed by a director; partner confirmation without an account. |
| `demo/*` | **Simulated office**: generic mail, calendar, bank, invoices and websites, with Sentinelle embedded. Never imitate a real brand here. |
| `v/[slug]` | Public official company page. `rejoindre/[token]` is the public invitation link. |
| `badge.js`, `api/badge/[slug]` | Embeddable "verified company" badge. |
| `api/v1/*` | Public API (key `stl_live_…`): `events` (pivot format), `webhooks/[connector]`, `checks`. |
| `api/cron/recover-events` | Scheduled re-run of stuck analyses (all companies). Needs `CRON_SECRET` (`Authorization: Bearer …`), else 404. Scheduled in `vercel.json`. |
| `api/lookup/[kind]`, `api/try` | Public autocomplete (`company`, `address`, `vat`) and the public "try it" check; rate limited in the database (`rate_limits`). |
| `site/`, `comment-ca-marche/`, `connecteurs/`, `securite/`, `observatoire/`, `partenaires-reseau/`, `equipe/`, `questions/`, `nouveautes/`, `accessibilite/`, `mentions-legales/`, `confidentialite/`, `conditions/` | Public website. **No fictional data or demo examples** here (CLAUDE.md). `site/fonds`, `site/navs`… are design sandboxes (demo only). |
| `not-found.tsx`, `error.tsx`, `global-error.tsx`, `(app)/error.tsx` | French 404 and error pages (the proxy rewrites `/demo` and `/visite` to the 404 outside `DEMO_MODE`). `(app)/error.tsx` keeps the console menu around an error. |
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
| `integrations/` | Connectors: the `Connector.toPivot` contract, the Zod pivot model (`pivot.ts`), idempotent ingestion (`ingest.ts`), API keys, instant checks (`checks.ts`). Demo connectors live in `connectors/`. |
| `network/` | Network: certification levels, channels (domain / IBAN / contact hashes), invitations, verification requests, outcomes. `registry-data.ts` = fictional demo companies. |
| `partners/portfolio.ts` | Partner space (Ordre / ORIAS / ACPR approval simulated). Aggregates only. |
| `protection/` | Threat base, look-alikes (`lookalike.ts`, simulated in demo), certified IBAN changes, KPIs, `savings.ts` (protected money, weekly summary: counts with `head`, sums paged by 1,000 rows since PostgREST caps each response). |
| `lookups/` | Public APIs with a timeout and cache: company search, address (IGN), VAT/VIES, domain age (RDAP), BODACC, **RNE directors** (`representatives.ts`), **SIM swap** (`sim-swap.ts`, simulated in demo). Fixed values for the fictional demo companies. |
| `verify/quick-check.ts` | Engine behind the "Verify" screen. |
| `team/` | Alert routing (categories, recipients, absent people replaced by their manager), demo HR sync. |
| `badge/badge.ts`, `directory/`, `training/`, `inbox.ts`, `resilience.ts` | Badge, directory, trainings, unified inbox, resilience score (counts only, no full table loads). |
| `security/` | Database rate limits (`rate-limit.ts`, table `rate_limits`, atomic `hit_rate_limit`), client IP, Turnstile CAPTCHA, TOTP (`strong-auth.ts`), devices, mailer (Brevo / SMTP / Mailpit), delegation, phone link. |
| `providers/` | Adapters for things simulated in demo (postal code at the head office, IBAN holder via PSD2). |
| `account/verified.ts`, `assistant/`, `guide/`, `demo/`, `site/` | Verified identity gate, in-app assistant (rules, closed page list), guide sheets, demo accounts and mode, public fraud stats. |
| `audit/log.ts` | `audit()`: log every sensitive action. Never put a secret or a full IBAN in it. |

### `src/components`, `src/lib`
- `components/ui/index.tsx`: shared primitives (`Badge`, `Button`, `PageHeader`, `cn`…). `components/network/action-form.tsx`: a form wired to a server action, with toasts and an optional phone approval.
- `components/forms/`: `Autocomplete`, `IbanInput`, `PhoneInput`, `AddressInput`, `EmailTypoHint`. `lib/smart-fields.ts`: pure IBAN, phone and email helpers.
- `components/layout/`: top bar, sidebar, mobile tab bar, ⌘K palette, presence bubbles. `components/approval/`: phone approval UI.
- `lib/supabase/`: `server.ts` (user session, **RLS applies**), `admin.ts` (service_role, **server only, bypasses RLS: always filter by `organization_id`**), `client.ts` (browser).
- `lib/env.ts`: validated environment variables (read them through `env`, not `process.env`). `INVESTIGATION_STEP_DELAY_MS` defaults to 600 ms in demo, 0 otherwise. `lib/iban.ts`: IBAN checksum and formatting.
- `src/proxy.ts`: session refresh and login redirect. Public paths that never need a session (`SESSIONLESS_PATHS`: website, guide, badge, `/api/lookup`, `/api/v1`…) skip the Supabase Auth call; the other paths use `auth.getClaims()` (local JWT check with asymmetric signing keys, falls back to `getUser()` otherwise). Optimistic only: real authorization is `getSession()` + RLS.

### Other
- `supabase/migrations/` (0001 → 0026; check `ls supabase/migrations` and take the next free number), `supabase/templates/magic_link.html`.
- `.github/workflows/ci.yml`: types + lint + unit tests (`pnpm test`, Vitest, `tests/`) on every push and pull request (no secrets, no build).
- `scripts/seed.ts` = demo data. **It resets everything and deletes API keys.**
- `docs/DATABASE.md` (schema, RLS, GDPR, pre-production gaps) and `docs/sentinelle-point-etape.pdf` (status report).
- `video/scripts/` = generator for the demo video (output not versioned).

**TPE mode**: `src/core/simple-mode.ts` (`getSimpleMode()`): companies with fewer than 10 active members see essentials first; advanced settings are folded into "Réglages avancés" sections. Never remove a feature for TPE: fold it.

## 4. Recipes
- **New page**: `src/app/(app)/<route>/page.tsx` (server component) and `actions.ts` (`"use server"`, Zod validation, `requirePermission`, `audit`, `revalidatePath`). Add it to the menu in `src/core/modules/registry.ts`.
- **New rule**: add it to `src/ai/rules/defaults.ts`, emit its `code` from a tool, add an example in `src/app/(app)/rules/examples.ts`.
- **New tool**: a `Tool` in `src/ai/tools/`, registered in `tools/index.ts`. It must stay read-only and never throw: return `[]` instead.
- **New connector**: implement `Connector` (`toPivot`) in `src/core/integrations/connectors/`, then register it in `integrations/registry.ts`.
- **Schema change**: add a new migration, run `migration up`, then `pnpm db:types`. Add RLS policies (`is_org_member`, `has_org_role`). Update the seed if needed.
- **Sensitive action**: add an entry to `APPROVAL_ACTIONS`, call `consumeApproval()` at the start of the action, and set `approval="…"` on the form.

## 5. Rules of the house (do not break)
1. **Alert, never block.** The LLM can neither lower a score nor decide on its own.
1b. **Module boundaries**: analysis triggers go through the event bus. A module may import **read** functions of another module; cross-domain **side effects** (create an alert elsewhere, notify) should go through an event.
2. Every server action checks permissions. Every DB access is scoped to the company (RLS or an explicit `organization_id`).
3. No secret, full IBAN or personal data in logs or the audit trail. No plain-text threat list, and never reveal who reported something.
4. Anything **simulated in demo** is labelled in the UI:
   - the registry for fictional companies, bank proof, SMS, partner approvals;
   - look-alike detection (no real DNS lookup);
   - the connector wizard, which makes no real connection;
   - SIM swap, URSSAF certificate checks, digital-ID and ID-document flows.
5. The simulated office never imitates a real brand (no Gmail, Outlook or real bank look-alike).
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
