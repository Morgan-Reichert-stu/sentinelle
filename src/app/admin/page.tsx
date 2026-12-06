import { AlertTriangle, Bot, Building2, CheckCircle2, CircleSlash, Inbox, Radar, Users } from "lucide-react";
import { Badge, cn, type Tone } from "@/components/ui";
import { platformOverview } from "@/core/admin/platform";
import { setWatchSourceEnabled } from "./actions";
import { Toggle } from "./toggle";

const KINDS: Record<string, { label: string; tone: Tone }> = {
  company: { label: "Entreprise", tone: "slate" },
  accountant: { label: "Cabinet comptable", tone: "blue" },
  insurer: { label: "Assureur", tone: "violet" },
  bank: { label: "Banque", tone: "teal" },
};
const n = (v: number) => v.toLocaleString("fr-FR");
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "jamais");

export default async function AdminHome() {
  const o = await platformOverview();
  const stuck = o.queue.dead + o.queue.failed;
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl">La plateforme, d&apos;un coup d&apos;œil</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Toutes les entreprises, en compteurs seulement : aucun mail, aucun IBAN, aucun montant ni contenu d&apos;alerte n&apos;est affiché ici.
        </p>
      </div>

      <section className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<Building2 className="size-4" />} label="Entreprises" value={n(o.totals.companies)} hint={`${n(o.totals.members)} personnes actives`} />
        <Stat icon={<AlertTriangle className="size-4" />} label="Alertes ouvertes" value={n(o.totals.openAlerts)} hint={`${n(o.totals.severeAlerts)} à risque élevé ou critique`} tone={o.totals.severeAlerts ? "warn" : undefined} />
        <Stat icon={<Bot className="size-4" />} label="Passages d'agents · 30 j" value={n(o.totals.runs)} hint={`${n(o.totals.runFailures)} en échec · ${n(o.totals.tokens)} jetons`} tone={o.totals.runFailures ? "warn" : undefined} />
        <Stat icon={<Inbox className="size-4" />} label="Propositions en attente" value={n(o.totals.proposals)} hint="d'une décision humaine" />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg">File de travail des agents</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <Cell label="En attente" value={o.queue.queued} />
            <Cell label="En cours" value={o.queue.running} />
            <Cell label="En échec" value={o.queue.failed} bad />
            <Cell label="Abandonnées" value={o.queue.dead} bad />
          </dl>
          <p className={cn("mt-4 flex items-start gap-2 text-xs", stuck ? "text-amber-700" : "text-emerald-700")}>
            {stuck ? <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />}
            {stuck ? "Des tâches n'ont pas abouti : chacune a été signalée à une personne (échec = fermé)." : "Aucune tâche bloquée."}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{n(o.totals.events)} événements reçus et {n(o.totals.investigations)} analyses sur 30 jours.</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg">Branchements</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {o.services.map((s) => (
              <li key={s.name} className="flex items-center gap-2">
                {s.on ? <CheckCircle2 className="size-4 shrink-0 text-emerald-600" /> : <CircleSlash className="size-4 shrink-0 text-slate-400" />}
                <span className="min-w-0 flex-1 truncate">{s.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{s.detail}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">Seul l&apos;état est montré ; les clés ne sont jamais affichées.</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="flex items-center gap-2 text-lg"><Radar className="size-4" /> Veille des menaces</h2>
          <p className="mt-1 text-xs text-muted-foreground">{n(o.watch.total)} publications · {n(o.watch.toQualify)} à qualifier par une personne</p>
          <ul className="mt-4 space-y-3 text-sm">
            {o.watch.sources.map((s) => (
              <li key={s.code} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{s.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {day(s.last_run_at)} · {s.last_status === "ok" ? `${s.last_item_count ?? 0} lues` : (s.last_status ?? "pas encore relevée")}
                  </p>
                </div>
                <Toggle action={setWatchSourceEnabled} code={s.code} on={s.is_enabled} label={s.name} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2 className="flex items-center gap-2 text-xl"><Users className="size-4" /> Entreprises</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-3 font-medium">Entreprise</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Niveau</th>
                <th className="px-4 py-3 text-right font-medium">Personnes</th>
                <th className="px-4 py-3 text-right font-medium">Alertes ouvertes</th>
                <th className="px-4 py-3 text-right font-medium">Passages d&apos;agents · 30 j</th>
                <th className="px-4 py-3 text-right font-medium">Jetons · 30 j</th>
              </tr>
            </thead>
            <tbody>
              {o.companies.map((c) => (
                <tr key={c.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3"><Badge tone={KINDS[c.kind]?.tone ?? "slate"}>{KINDS[c.kind]?.label ?? c.kind}</Badge></td>
                  <td className="px-4 py-3 tabular-nums">{c.level}/4</td>
                  <td className="px-4 py-3 text-right tabular-nums">{n(c.members)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {n(c.openAlerts)}
                    {c.severeAlerts > 0 && <span className="ml-1.5 text-xs text-red-600">dont {n(c.severeAlerts)} graves</span>}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{n(c.runs)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{n(c.tokens)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Stat({ icon, label, value, hint, tone }: { icon: React.ReactNode; label: string; value: string; hint: string; tone?: "warn" }) {
  return (
    <div className="bg-card p-5">
      <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{icon} {label}</p>
      <p className="mt-2 text-4xl font-semibold tabular-nums">{value}</p>
      <p className={cn("mt-1 text-xs", tone === "warn" ? "text-amber-700" : "text-muted-foreground")}>{hint}</p>
    </div>
  );
}

function Cell({ label, value, bad }: { label: string; value: number; bad?: boolean }) {
  return (
    <div className="rounded-xl bg-surface-2 px-3 py-2.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("text-2xl font-semibold tabular-nums", bad && value > 0 && "text-amber-700")}>{value.toLocaleString("fr-FR")}</dd>
    </div>
  );
}
