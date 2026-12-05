# AI layer — analysis engine

Principle: **tools observe, rules judge, the LLM explains.** The score is deterministic; the LLM can neither lower it nor decide on its own.

| Path | Role |
|---|---|
| `orchestrator/orchestrator.ts` | Receives events from the bus (`src/core/events`), runs the tools in order, computes the score, creates the alert (with `amountAtStake`) and routes it (`src/core/team/alert-routing.ts`). |
| `tools/` | Read-only checks that return signals: sender and domain (RDAP), message, IBAN, calendar, network, payment profile, reputation, legal notices (BODACC). The order is set in `tools/index.ts`. |
| `rules/defaults.ts` + `rules/engine.ts` | 34 rules (code, weight, dimension N/P/E/reputation). Each company can override them (`rules` table). |
| `scoring.ts` | `max(1−(1−0.6N)(1−0.4P)(1−0.4E), reputation)`. The alert threshold depends on the vigilance level (`vigilance.ts`). |
| `core/context.ts` | Read-only data access, scoped to one company. |
| `core/store.ts` | Writes done by the AI: investigations, steps, alerts. Never business data. |
| `core/llm.ts` | Claude client. Without a key, a fallback text is used. |
| `agents/investigator.ts` | Writes the summary and recommendation from the signals. |

See `docs/CODEMAP.md` for the overall map and the recipes (add a rule, a tool, a connector).
