# Sentinelle — Database

> How Sentinelle stores data, how tenants are isolated, how the shared threat base works, and what we do (and still have to do) for data security and privacy.

---

## 1. Technology

| Layer | Choice | Why |
|---|---|---|
| Database | **PostgreSQL** (via **Supabase**) | Mature relational engine, strong constraints, row-level security built in. |
| Local dev | Supabase CLI in Docker (`pnpm db:start`) | Same stack as production, runs offline. |
| Schema | Versioned SQL migrations in `supabase/migrations/` | Reviewable, replayable, no hidden changes. |
| Types | Generated TypeScript types (`pnpm db:types` → `src/lib/supabase/database.types.ts`) | Queries are type-checked against the real schema. |
| Validation | **Zod** on every server action and API input | Bad data is rejected before it reaches the database. |
| Auth | Supabase Auth (email + password, or 6-digit email code) | Sessions are JWTs that Postgres understands (`auth.uid()`). |
| Local mail | Mailpit (`http://localhost:54324`) | Login codes and invitations are captured locally, never sent. |

### Three database clients, three trust levels

| Client | File | Runs as | Used for |
|---|---|---|---|
| Browser | `src/lib/supabase/client.ts` | the signed-in user | Almost nothing: the app is server-first. |
| Server | `src/lib/supabase/server.ts` | the signed-in user (JWT from cookies) | **Default for all pages and actions.** Row-level security applies. |
| Admin | `src/lib/supabase/admin.ts` | `service_role` (bypasses RLS) | Background jobs, AI pipeline, public API, cross-tenant aggregates. Marked `server-only`, never shipped to the browser, and **every query is filtered by `organization_id` by hand**. |

---

## 2. Multi-tenancy and access control

Every business table has an `organization_id`. A company only ever sees its own rows.

**Row-level security (RLS) is enabled on every table.** Policies rely on two `security definer` helpers (they avoid recursive RLS checks):

- `is_org_member(org)`: the current user is an active member of `org`.
- `has_org_role(org, roles[])`: same check, plus the member has one of the given roles.

Typical policies:

| Action | Rule |
|---|---|
| Read | any active member of the organization |
| Create / update business data | members with a role allowed to work on it (e.g. finance roles for bank accounts and invoices) |
| Delete | owner or admin only |
| Team, API keys, alert routing | owner or admin only |
| Audit log | owner or admin, read only |

**Roles** (`member_role`): `owner` > `admin` > `manager` > `accountant` > `employee` > `viewer`.
The application enforces the same matrix in `src/core/auth/permissions.ts` (defence in depth: the UI hides, the server action refuses, the database refuses).

Extra team guard-rails (server side):
- you cannot change your own role;
- you can only edit members ranked below you;
- you cannot grant a role equal to or above yours (except the owner);
- no loops in the reporting hierarchy;
- an organization always keeps at least one active owner.

---

## 3. Schema overview

Migrations are applied in order. Each one covers one domain.

| # | Migration | Main tables | Purpose |
|---|---|---|---|
| 1 | `core` | `organizations`, `profiles`, `organization_members`, `events`, `audit_logs` | Tenants, users, roles, hierarchy, approval limits, event bus, audit trail. |
| 2 | `modules` | `counterparties`, `contacts`, `bank_accounts`, `emails`, `calendar_events`, `bank_transactions`, `invoices`, `invoice_lines`, `invoice_sequences`, `payments` | The company's day-to-day data: partners, trusted contacts, IBANs, mail, agenda, bank, invoicing. |
| 3 | `ai` | `investigations`, `investigation_steps`, `alerts`, `rules`, `behavior_profiles`, `reputation_entries`, `reputation_reports` | Analysis pipeline (what was checked, why), alerts, detection rules, learned habits, shared threat base. |
| 4 | `network` | `org_relationships`, `network_invitations`, `verification_requests`, `org_notifications`, `org_channels` | The trust registry: company-to-company links, invitations, "is this really you?" confirmations. |
| 5 | `integrations` | `integrations`, `external_refs`, `api_keys` | Connectors to CRMs / ERPs / HR tools, external ID mapping, public API keys. |
| 6 | `protection` | `domain_watch`, `certified_changes`, `certified_change_receipts`, `reputation_disputes`, `training_completions` | Lookalike domains, certified bank detail changes, threat disputes, training. |
| 7 | `certified_changes_access` | (policy) | A client can read a certified change only if it was sent to them. |
| 8 | `team_kpi` | `alert_routes` | Who receives which alert category; HR sync source on members and absences. |
| 9 | `vigilance` | (`organizations.alert_threshold`) | Per-company alert threshold (Relaxed 55 / Balanced 40 / Strict 25). |
| 10 | `alert_recipients` | `alert_recipients`, `alerts.category` | Who was notified for each alert, and why (route, default, or stand-in for an absent colleague). |
| 11 | `directory` | `directory_companies` | Public company directory imported from the INSEE Sirene base (legal entities only, publishable units only, no executives' names). |

### Key relationships

```
organizations ─┬─< organization_members (role, manager_id, approval_limit)
               ├─< counterparties ─┬─< contacts
               │                   ├─< bank_accounts (verification status)
               │                   └─< invoices / payments / bank_transactions
               ├─< emails, calendar_events
               ├─< events ──> investigations ─< investigation_steps
               │                    └──> alerts
               └─< audit_logs

organizations >──< organizations   via org_relationships (customer ⇄ supplier, both certified)
reputation_entries (shared, no tenant) ─< reputation_reports (one per organization)
```

---

## 4. How data flows

**Modules never call each other.** They publish events and react to them (`src/core/events`):

1. Something happens: a mail arrives, a payment is created, a CRM sends a webhook.
2. A row is written in its table, then an event is inserted into `events` (`mail.received`, `payment.created`…).
3. The AI pipeline picks the event up and runs **tools** (observe facts), then **rules** (judge), then computes a **deterministic score** (`src/ai/scoring.ts`).
4. Every step is stored in `investigation_steps`. An `alert` is created if the score reaches the threshold.
5. The LLM only writes the explanation. It can neither lower the score nor decide on its own.

**Ingestion from external tools** (`src/core/integrations/ingest.ts`) is **idempotent**:
- every record carries the source tool's ID, remembered in `external_refs`;
- replaying the same record creates nothing new;
- partners are matched in this order: external ID > SIREN > VAT number > IBAN > email domain > name.

---

## 5. The shared threat base

This is the only data **shared across companies**. It is built so that it cannot be used as a public blacklist or to identify anyone.

| Principle | How it is implemented |
|---|---|
| **No clear values** | Identifiers (email, domain, phone, IBAN, URL) are normalized, then stored only as a **SHA-256 hash** (`identifier_hash`). The base never contains a readable IBAN or address. |
| **No list** | There is no "list all" endpoint. You can only ask "is *this* value known?" through `lookup_identifier`, which returns a status and counters. |
| **No reporter identity** | `reputation_reports` links a report to an organization, but no function ever returns who reported. Only aggregates go out. |
| **Graded statuses** | `suspect` (reported) → `blacklisted` (confirmed by ≥ 2 distinct companies, more fraud than legitimate reports) → `greenlisted` (≥ 3 legitimate, no fraud). One company alone cannot blacklist anyone. |
| **Right to contest** | `reputation_disputes`: anyone listed can contest. Disputes are reviewed, and an entry can be withdrawn. This limits defamation risk and supports GDPR rights. |
| **Write access** | Reporting goes through `security definer` functions only. Direct writes to the threat tables are not allowed. |
| **Statistics** | `threat_stats()` and the KPI page (`/protection/indicateurs`) only expose counts. |

---

## 6. Data security

### Secrets and tokens
| Item | Storage |
|---|---|
| User passwords | Handled by Supabase Auth (bcrypt). Never stored by the app. |
| Login codes | 6 digits, valid **10 minutes**, single use, sent only to the professional address. |
| API keys (`stl_live_…`) | Only a **SHA-256 hash** and a short prefix are stored. The full key is shown once. Keys have scopes, can be revoked, and are rate-limited (60 requests/min). |
| Invitation tokens | Stored as a SHA-256 hash. The link is shown once (demo) or emailed (production). |
| `service_role` key | Server environment only (`.env.local`, git-ignored). Never sent to the browser. |

### Integrity
- Strong constraints: `check`, `unique`, foreign keys, IBAN / SIREN format checks in the database (the IBAN checksum is verified by the app before writing).
- **Issued invoices cannot be deleted or modified** (trigger `protect_issued_invoice`; a credit note is required). Invoice numbers are sequential with no gaps (`next_invoice_number`), as French law requires.
- Every sensitive action is written to `audit_logs`: who, what, when, on which object. The log is append-only for users.

### Authentication rules
- **Professional email only**: personal mailboxes (Gmail, Outlook.com, Orange, Free…) are refused at sign-up and code login.
- Generic error messages: login never reveals whether an account exists.
- Redirects after login only go to internal paths (no open redirect).

---

## 7. Privacy (GDPR)

| GDPR principle | What Sentinelle does |
|---|---|
| **Data minimization** | We store what is needed to judge a situation: partner identities, trusted contacts, IBANs, mail metadata. The shared base keeps hashes only. |
| **Purpose limitation** | Data is used for fraud prevention only. No advertising, no resale. |
| **Isolation** | RLS: one company never reads another company's data. Cross-company exchange only happens through explicit, consented links (`org_relationships`, verification requests). |
| **Transparency** | Every alert shows its reasons (`investigation_steps`). The detection rules are visible in Settings > Rules. |
| **Human control** | Sentinelle **alerts, it never blocks**. A human always decides. |
| **Rights of data subjects** | Dispute and removal process for the threat base. Deleting an organization cascades to all its data. |
| **Training data** | Team training results are tracked without ranking people's mistakes. |

---

## 8. Demo specifics

- `DEMO_MODE=true` enables the account switcher and **simulated proofs**: company registry, bank verification, SMS. They are clearly labelled in the UI. DNS ownership checks are really attempted.
- Lookalike domain watch **does not query real DNS** in demo mode, to avoid targeting real third-party sites.
- `pnpm seed` resets the demo with fictional companies: Nova Services, TRR, CloudNet. It also creates 90 days of fictional threat history and **deletes API keys** (recreate one before `pnpm demo:crm`).
- Demo accounts: `demo@sentinelle.test` and `elodie@trr.test`. `.test` domains never receive real mail. Codes land in Mailpit.

### Commands

```bash
pnpm db:start                      # start local Supabase (Docker)
pnpm db:reset                      # rebuild the schema from migrations
pnpm exec supabase migration up    # apply new migrations only
pnpm db:types                      # regenerate TypeScript types
pnpm seed                          # load demo data (resets it)
```

---

## 9. Before production: known gaps

Honest list of what the MVP does **not** yet do:

1. **Keyed hashing for the threat base.** Plain SHA-256 is fine for IBANs, but phone numbers and short domains could be guessed by brute force. Switch to **HMAC-SHA-256 with a server-side secret** (pepper).
2. **Rate limiting** for login, signup, codes and public lookups is **database-backed** (table `rate_limits`, atomic function `hit_rate_limit`, migration 0024), fail-closed for sensitive limits. Still in memory, per instance: the badge endpoint limit (the badge response is never cached by a CDN: `Cache-Control: private, max-age=60`, since it depends on the calling site) and the public-API response cache (`src/core/lookups/cache.ts`). Move those to a shared store before large scale.
3. **Hosting**: use a Supabase project in an **EU region**, with point-in-time recovery backups. Encryption at rest is provided by the platform.
4. **Retention policy**: automatic purge of old emails, investigations and audit logs (e.g. 13 months for mail metadata, 10 years for invoices).
5. **Data export** for the right of access and portability (per organization and per person).
6. **Real proofs**: plug in the official company registry (INSEE / RNE), bank verification (open banking / IBAN check) and an SMS provider in place of the demo simulations.
7. **Transactional email**: a real SMTP provider for login codes and invitations, with SPF / DKIM / DMARC on our own domain.
8. **Alert delivery channels**: alerts are routed to the right people (`alert_recipients`) and shown in their inbox; email / chat push to those people is not wired yet.
9. **Security review**: a penetration test and an RLS policy review before opening to real customers.
10. **Event processing**: events are analysed in `after()`. Stuck events (`pending` > 2 min, `processing` > 10 min) and events the orchestrator marked `failed` after an exception (less than 24 h old) are re-run at most twice by `src/core/events/recovery.ts` (counter in `payload._recovery`), then marked `failed`. Recovery runs once after each new event of the same company and from the scheduled route `GET /api/cron/recover-events` (secret `CRON_SECRET`, schedule in `vercel.json`). Before a re-run, the event's investigations left `running` are marked `failed`, and the event is closed without re-run if one of its investigations already produced an alert. `failed` events, and events stuck for more than 15 min, are listed for À traiter by `src/core/events/unfinished.ts` (« Analyse non aboutie »). The cron runs once a day on Vercel Hobby. At scale, use a real queue (pgmq / Supabase Queues).
11. **Backups and ownership**: move the projects to a company-owned Supabase organization with PITR and a scheduled logical export.
