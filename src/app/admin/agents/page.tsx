import { ArrowDown, ArrowRight, CheckCircle2, Database, FileText, Hand, Scale, UserCheck, XCircle, Zap } from "lucide-react";
import { AGENT_LABELS } from "@/ai/pool/plan";
import { cn } from "@/components/ui";
import { agentSchema } from "@/core/admin/platform";
import { LOCKED_AGENTS, PIPELINE, SIDE_AGENTS, schemaChecks, type AgentNode } from "@/core/admin/schema";
import { setAgentEnabled } from "../actions";
import { Toggle } from "../toggle";

const MISSIONS: Record<string, string> = {
  ...Object.fromEntries(Object.entries(AGENT_LABELS).map(([k, v]) => [k, v.mission])),
  assistant: "Répond aux personnes : console, WhatsApp, téléphone",
  watcher: "Lit les flux publics et alimente la bibliothèque d'attaques",
};
const COLORS: Record<string, string> = { ...Object.fromEntries(Object.entries(AGENT_LABELS).map(([k, v]) => [k, v.color])), watcher: "#fbbf24" };
const EVENTS: Record<string, string> = { "mail.received": "Mail reçu", "payment.created": "Virement créé", "invoice.received": "Facture reçue", "bank_account.added": "Nouvel IBAN" };
const n = (v: number) => v.toLocaleString("fr-FR");

/** Tables de la couche agents et ce qui les relie (les compteurs sont lus en base). */
const DATA: { title: string; note: string; tables: { name: string; role: string; link?: string }[] }[] = [
  {
    title: "Exécution",
    note: "Une ligne par travail confié, par passage et par appel d'outil.",
    tables: [
      { name: "agent_tasks", role: "File de travail : une tâche est remise à un seul agent à la fois", link: "→ events, investigations" },
      { name: "agent_runs", role: "Chaque passage d'un agent : consigne utilisée, jetons, coût", link: "→ agent_tasks" },
      { name: "agent_tool_calls", role: "Chaque appel d'outil, autorisé ou refusé (identifiants, jamais le contenu)", link: "→ agent_runs" },
      { name: "agent_proposals", role: "Actions demandées, en attente d'une personne", link: "→ alerts, action_approvals" },
    ],
  },
  {
    title: "Définition",
    note: "Qui sont les agents et ce que chacun a le droit d'appeler.",
    tables: [
      { name: "agent_prompts", role: "Consignes versionnées de chaque agent" },
      { name: "agent_tools", role: "Catalogue des outils : ce que chacun lit et écrit" },
      { name: "agent_tool_grants", role: "Autorisations : quel agent peut appeler quel outil", link: "agents ↔ agent_tools" },
      { name: "org_agent_settings", role: "Réglages par entreprise : arrêt d'un agent, plafond mensuel", link: "→ organizations" },
    ],
  },
  {
    title: "Connaissance",
    note: "Ce que les agents savent. Les textes venus de l'extérieur sont marqués non fiables.",
    tables: [
      { name: "attack_types", role: "Bibliothèque des attaques" },
      { name: "signal_catalog", role: "Signaux qui les révèlent" },
      { name: "control_catalog", role: "Contrôles qui les bloquent" },
      { name: "threat_watch_items", role: "Publications relevées par le veilleur", link: "→ attack_types" },
      { name: "agent_knowledge", role: "Textes de référence par entreprise" },
      { name: "agent_memory", role: "Notes de travail, confirmées par une personne" },
    ],
  },
];

export default async function AdminAgents() {
  const { nodes, tools, failures, tables } = await agentSchema();
  const byCode = new Map(nodes.map((x) => [x.code, x]));
  const get = (codes: string[]) => codes.map((c) => byCode.get(c)).filter((x): x is AgentNode => !!x);
  const checks = schemaChecks(nodes);
  const events = [...new Set(nodes.flatMap((x) => x.handles))];

  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-3xl">Les agents IA</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Le schéma ci-dessous est lu en base : il montre les agents tels qu&apos;ils tournent, pas tels qu&apos;on les a dessinés.
          Les agents conseillent, les règles décident, une personne valide.
        </p>
      </div>

      {/* Schéma : parcours d'un événement */}
      <section data-agent-schema>
        <h2 className="text-xl">Le parcours d&apos;un événement</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card p-5">
          <div className="flex min-w-[1080px] items-stretch gap-2">
            <Stage title="Arrive">
              <div className="space-y-1.5">
                {events.map((e) => (
                  <p key={e} className="flex items-center gap-1.5 rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs"><Zap className="size-3 text-amber-500" /> {EVENTS[e] ?? e}</p>
                ))}
              </div>
            </Stage>
            {PIPELINE.map((s) => (
              <Stage key={s.title} title={s.title} arrow>
                <div className="space-y-2">{get(s.agents).map((a) => <AgentCard key={a.code} a={a} />)}</div>
              </Stage>
            ))}
            <Stage title="Décident" arrow>
              <div className="space-y-2">
                <Fixed icon={<Scale className="size-4" />} title="Les règles" text="Calculent le score et déclenchent l'alerte. Le modèle ne peut pas le baisser." />
                <Fixed icon={<UserCheck className="size-4" />} title="Une personne" text="Reçoit l'alerte et accepte ou refuse chaque proposition." />
              </div>
            </Stage>
          </div>
          <div className="mt-5 flex items-center gap-2 border-t border-dashed border-border pt-4 text-xs text-muted-foreground"><ArrowDown className="size-3.5" /> En dehors de l&apos;analyse d&apos;un événement</div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:max-w-2xl">{get(SIDE_AGENTS).map((a) => <AgentCard key={a.code} a={a} />)}</div>
        </div>
      </section>

      {/* Garde-fous vérifiés */}
      <section>
        <h2 className="text-xl">Garde-fous, vérifiés à l&apos;instant</h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-3">
          {checks.map((c) => (
            <li key={c.label} className={cn("flex items-start gap-2.5 rounded-2xl border p-4 text-sm", c.ok ? "border-emerald-200 bg-emerald-50/60" : "border-red-200 bg-red-50")}>
              {c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-red-600" />}
              <span>{c.label}{!c.ok && c.detail ? <span className="mt-1 block text-xs text-red-700">Concerné : {c.detail}</span> : null}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Droits de chaque agent */}
      <section>
        <h2 className="text-xl">Ce que chaque agent a le droit de faire</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[960px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-3 font-medium">Agent</th>
                <th className="px-4 py-3 font-medium">En service</th>
                <th className="px-4 py-3 font-medium">Consigne</th>
                <th className="px-4 py-3 text-right font-medium">Lire</th>
                <th className="px-4 py-3 text-right font-medium">Tracer</th>
                <th className="px-4 py-3 text-right font-medium">Proposer</th>
                <th className="px-4 py-3 text-right font-medium">Internet</th>
                <th className="px-4 py-3 font-medium">Tables écrites</th>
                <th className="px-4 py-3 text-right font-medium">Passages · 30 j</th>
              </tr>
            </thead>
            <tbody>
              {nodes.map((a) => (
                <tr key={a.code} className="border-b border-border align-top last:border-0">
                  <td className="px-4 py-3">
                    <p className="flex items-center gap-2 font-medium"><span className="size-2.5 rounded-full" style={{ background: COLORS[a.code] ?? "#94a3b8" }} /> {a.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{MISSIONS[a.code] ?? ""}</p>
                  </td>
                  <td className="px-4 py-3"><Toggle action={setAgentEnabled} code={a.code} on={a.enabled} label={a.name} locked={LOCKED_AGENTS.includes(a.code)} /></td>
                  <td className="px-4 py-3 tabular-nums">{a.promptVersion ? `version ${a.promptVersion}` : <span className="text-muted-foreground">sans modèle</span>}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.tools.read.length}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.tools.write_trace.length}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.tools.propose.length}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.tools.network.length}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{a.writes.length ? a.writes.join(", ") : "aucune"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{n(a.runs)}{a.failures > 0 && <span className="ml-1.5 text-xs text-amber-700">{n(a.failures)} en échec</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="mt-3 rounded-2xl border border-border bg-card p-4 text-sm">
          <summary className="cursor-pointer font-medium">Détail des {tools.length} outils et de leurs autorisations</summary>
          <ul className="mt-3 grid gap-x-6 gap-y-2 md:grid-cols-2">
            {tools.map((t) => (
              <li key={t.code} className="text-xs">
                <code className="font-semibold text-foreground">{t.code}</code> <span className="text-muted-foreground">· {t.kind} · {nodes.filter((a) => Object.values(a.tools).some((l) => l.includes(t.code))).map((a) => a.name).join(", ") || "accordé à personne"}</span>
                <span className="block text-muted-foreground">{t.description}</span>
              </li>
            ))}
          </ul>
        </details>
      </section>

      {/* Schéma des données */}
      <section data-data-schema>
        <h2 className="flex items-center gap-2 text-xl"><Database className="size-4" /> Le schéma des données</h2>
        <p className="mt-1 text-sm text-muted-foreground">La trace visible par le client reste la chaîne existante : événement → analyse → étapes → alerte. Les tables ci-dessous s&apos;y rattachent.</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {DATA.map((g) => (
            <div key={g.title} className="rounded-2xl border border-border bg-card p-5">
              <h3 className="font-heading text-lg">{g.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{g.note}</p>
              <ul className="mt-4 space-y-3">
                {g.tables.map((t) => (
                  <li key={t.name} className="text-sm">
                    <p className="flex items-baseline justify-between gap-2">
                      <code className="text-[13px] font-semibold">{t.name}</code>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{n(tables[t.name as keyof typeof tables] ?? 0)} lignes</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{t.role}{t.link ? <span className="ml-1 text-foreground/60">{t.link}</span> : null}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Derniers échecs */}
      <section>
        <h2 className="text-xl">Derniers passages en échec</h2>
        {failures.length === 0 ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700"><CheckCircle2 className="size-4" /> Aucun passage en échec enregistré.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card text-sm">
            {failures.map((f, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3">
                <span className="w-44 shrink-0 font-medium">{byCode.get(f.agent_code)?.name ?? f.agent_code}</span>
                <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{(f.error ?? f.status).slice(0, 160)}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{new Date(f.started_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stage({ title, arrow, children }: { title: string; arrow?: boolean; children: React.ReactNode }) {
  return (
    <>
      {arrow && <div className="flex items-center text-muted-foreground"><ArrowRight className="size-4" /></div>}
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
        <div className="flex flex-1 flex-col justify-center">{children}</div>
      </div>
    </>
  );
}

function AgentCard({ a }: { a: AgentNode }) {
  const total = a.tools.read.length + a.tools.write_trace.length + a.tools.propose.length + a.tools.network.length;
  return (
    <div data-agent={a.code} className={cn("rounded-xl border border-border bg-background p-3", !a.enabled && "opacity-55")}>
      <p className="flex items-center gap-2 text-sm font-semibold">
        <span className="size-2.5 shrink-0 rounded-full" style={{ background: COLORS[a.code] ?? "#94a3b8" }} />
        <span className="min-w-0 truncate">{a.name}</span>
      </p>
      <p className="mt-1 text-xs leading-snug text-muted-foreground">{MISSIONS[a.code] ?? ""}</p>
      <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1"><FileText className="size-3" /> {a.promptVersion ? `v${a.promptVersion}` : "—"}</span>
        <span>{total} outils</span>
        {a.tools.propose.length > 0 && <span className="flex items-center gap-1 text-amber-700"><Hand className="size-3" /> propose</span>}
        {!a.enabled && <span className="font-semibold text-red-600">à l&apos;arrêt</span>}
      </p>
    </div>
  );
}

function Fixed({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-400 bg-surface-2 p-3">
      <p className="flex items-center gap-2 text-sm font-semibold">{icon} {title}</p>
      <p className="mt-1 text-xs leading-snug text-muted-foreground">{text}</p>
    </div>
  );
}
