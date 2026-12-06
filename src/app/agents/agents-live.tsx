"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, BadgeEuro, Bot, CheckCircle2, Crown, Fish, Info, Loader2, Lock, MailCheck, Radar, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import { AGENT_LABELS, type AgentCode } from "@/ai/pool/plan";
import type { LiveSnapshot } from "@/core/pool/live";
import type { WatchSummary } from "@/core/watch/run";
import type { Scenario } from "@/core/demo/scenarios";
import type { SceneAgent, Spark } from "./scene";

const AgentsScene = dynamic(() => import("./scene"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-emerald-200/50">Chargement de la scène 3D…</div>,
});

const SCENARIO_BUTTONS: { key: Scenario; label: string; hint: string; icon: typeof Fish }[] = [
  { key: "fake_rib", label: "Faux changement de RIB", hint: "Un fournisseur « change de banque »", icon: BadgeEuro },
  { key: "ceo_fraud", label: "Fraude au président", hint: "Le dirigeant exige un virement discret", icon: Crown },
  { key: "phishing", label: "Hameçonnage", hint: "Fausse banque, faux lien de connexion", icon: Fish },
  { key: "prompt_injection", label: "Injection d'instructions", hint: "Le mail tente de manipuler les agents IA", icon: Bot },
  { key: "legit", label: "Mail légitime", hint: "Un vrai fournisseur, rien d'anormal", icon: MailCheck },
];

const LEVEL_TEXT: Record<string, { label: string; className: string }> = {
  none: { label: "Aucun risque", className: "text-emerald-300" },
  low: { label: "Risque faible", className: "text-emerald-300" },
  medium: { label: "À vérifier", className: "text-amber-300" },
  high: { label: "Risque élevé", className: "text-orange-400" },
  critical: { label: "Risque critique", className: "text-red-400" },
};

type Current = NonNullable<LiveSnapshot["current"]>;
const label = (code: string) => AGENT_LABELS[code as AgentCode] ?? { name: code, mission: "", color: "#94a3b8" };

function agentStatus(tasks: Current["tasks"], code: string): SceneAgent["status"] {
  const mine = tasks.filter((t) => t.agent_code === code);
  if (mine.some((t) => t.status === "running")) return "active";
  if (mine.some((t) => t.status === "queued")) return "waiting";
  if (mine.some((t) => t.status === "dead" || t.status === "failed")) return "failed";
  if (mine.some((t) => t.status === "done")) return "done";
  return "idle";
}

function outcomeColor(outcome: string, agent: string) {
  if (outcome === "fail") return "#ef4444";
  if (outcome === "warn") return "#f59e0b";
  if (outcome === "pass") return "#34d399";
  return label(agent).color;
}

/** « il y a 3 min » : âge d'une date, pour la dernière tournée de veille. */
function since(iso: string) {
  const min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  return h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`;
}

export function AgentsLive({ companyName }: { companyName: string }) {
  const [snap, setSnap] = useState<LiveSnapshot | null>(null);
  const [watch, setWatch] = useState<(WatchSummary & { ago: string | null }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingSince, setPendingSince] = useState<number | null>(null);
  const [launching, setLaunching] = useState<Scenario | null>(null);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const seen = useRef<{ id: string | null; steps: Set<number> }>({ id: null, steps: new Set() });
  const feed = useRef<HTMLDivElement>(null);

  const current = snap?.current ?? null;
  const running = !!current && current.status === "running";
  // Lancée, mais l'enquête n'est pas encore visible : le chef d'orchestre « arrive »
  const waitingNew = pendingSince != null && (!current || Date.parse(current.startedAt) < pendingSince);
  const busy = running || waitingNew || launching != null;

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/agents-live", { cache: "no-store" });
      if (!res.ok) throw new Error(res.status === 404 ? "Démonstration indisponible (DEMO_MODE et AGENT_POOL requis)." : "Connexion au serveur impossible.");
      const data = (await res.json()) as LiveSnapshot & { watch?: WatchSummary | null };
      setWatch(data.watch ? { ...data.watch, ago: data.watch.lastRunAt ? since(data.watch.lastRunAt) : null } : null);
      setError(null);
      setSnap(data);
      // Nouvelles étapes → étincelles (un constat qui revient au chef d'orchestre)
      const cur = data.current;
      if (cur) {
        const first = seen.current.id !== cur.id;
        if (first) seen.current = { id: cur.id, steps: new Set() };
        const fresh = cur.steps.filter((s) => !seen.current.steps.has(s.id));
        fresh.forEach((s) => seen.current.steps.add(s.id));
        // Au premier affichage d'une analyse déjà terminée, pas de feu d'artifice rétroactif
        if (!(first && cur.status !== "running") && fresh.length) {
          const now = performance.now();
          const born = fresh.filter((s) => s.agent !== "leader").map((s, i) => ({ id: `${s.id}`, agent: s.agent, color: outcomeColor(s.outcome, s.agent), born: now + i * 140 }));
          setSparks((prev) => [...prev.filter((p) => now - p.born < 1600), ...born]);
        }
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  // Rythme de rafraîchissement : rapide pendant une analyse, lent sinon
  useEffect(() => {
    const first = setTimeout(() => void refresh(), 0);
    const t = setInterval(() => void refresh(), busy ? 600 : 4000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [refresh, busy]);

  // Le fil défile jusqu'au dernier constat
  const stepCount = current?.steps.length ?? 0;
  useEffect(() => {
    feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: "smooth" });
  }, [stepCount]);

  async function launch(scenario: Scenario) {
    setLaunching(scenario);
    try {
      const res = await fetch("/api/agents-live/simulate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Lancement impossible.");
      // Heure de lancement donnée par le serveur (même horloge que les enquêtes)
      setPendingSince(Date.parse(body.launchedAt));
      setSparks([]);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLaunching(null);
    }
  }

  const sceneAgents: SceneAgent[] = useMemo(
    () => (snap?.agents ?? []).map((a) => ({ code: a.code, name: label(a.code).name, color: label(a.code).color, status: current && !waitingNew ? agentStatus(current.tasks, a.code) : "idle" })),
    [snap?.agents, current, waitingNew],
  );
  const leader = sceneAgents.find((a) => a.code === "leader");
  const shown = waitingNew ? null : current;
  const offline = shown?.runs[0]?.model === "règles (hors ligne)";
  const denied = shown?.toolCalls.filter((c) => c.status === "denied").length ?? 0;
  const tasksDone = shown?.tasks.filter((t) => t.status === "done").length ?? 0;
  const incomplete = shown?.alert?.title?.startsWith("Analyse incomplète") ?? false;
  const duration = shown?.completedAt ? Math.max(0, (new Date(shown.completedAt).getTime() - new Date(shown.startedAt).getTime()) / 1000) : null;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#040b07] text-emerald-50">
      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_50%_45%,transparent_35%,rgba(4,11,7,0.55)_80%)]" />
      <div className="absolute inset-0">
        <AgentsScene
          agents={sceneAgents}
          leaderActive={running || waitingNew || (!!leader && (leader.status === "active" || leader.status === "waiting"))}
          score={shown?.status === "completed" ? shown.score : null}
          level={shown?.status === "completed" ? shown.level : null}
          sparks={sparks}
        />
      </div>

      {/* En-tête */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-4 p-5 sm:p-7">
        <div>
          <div className="flex items-center gap-2 text-[13px] font-medium tracking-[0.14em] text-green-400">
            <span className="grid size-6 place-items-center rounded-lg border border-green-400/30 bg-green-400/10 shadow-[0_0_18px_rgba(74,222,128,0.35)]">
              <ShieldCheck className="size-3.5" />
            </span>
            SENTINELLE · POOL D&apos;AGENTS
          </div>
          <h1 className="mt-2 text-2xl font-medium tracking-tight sm:text-[34px]">Les agents en direct</h1>
          <p className="mt-1 text-sm text-emerald-100/60">
            Les agents <span className="text-green-400">conseillent</span> · les règles <span className="text-amber-300">décident</span> · les personnes{" "}
            <span className="text-teal-300">valident</span>
          </p>
          {watch && watch.sources > 0 && (
            <div data-watch className="pointer-events-auto mt-4 w-[min(360px,calc(100vw-2.5rem))] rounded-[20px] border border-emerald-300/10 bg-[#0b1611]/75 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_24px_60px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl">
              <div className="flex items-center gap-2.5">
                <span className="relative grid size-9 shrink-0 place-items-center rounded-xl border border-green-400/25 bg-green-400/[0.07] text-green-400">
                  <Radar className="size-[18px]" />
                  <span className="absolute -right-0.5 -top-0.5 size-2 animate-pulse rounded-full bg-green-400 shadow-[0_0_8px_#4ade80]" />
                </span>
                <div className="min-w-0">
                  <div className="text-[14px] font-medium">Veilleur · en continu</div>
                  <div className="text-[11px] text-emerald-100/45">
                    {watch.sources} sources officielles · {watch.ago ? `dernière tournée ${watch.ago}` : "première tournée à venir"}
                  </div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  [watch.linked, "publications reliées"],
                  [watch.attackTypesSeen, "types d'attaque observés"],
                  [watch.candidates, "à qualifier par une personne"],
                ].map(([n, label]) => (
                  <div key={label} className="rounded-xl border border-emerald-300/[0.06] bg-white/[0.02] px-1.5 py-2">
                    <div className="text-[20px] font-light leading-none tabular-nums">{n}</div>
                    <div className="mt-1 text-[10px] leading-tight text-emerald-100/45">{label}</div>
                  </div>
                ))}
              </div>
              {watch.latest.length > 0 && (
                <ul className="mt-3 space-y-1.5 border-t border-emerald-300/10 pt-2.5">
                  {watch.latest.slice(0, 2).map((i) => (
                    <li key={i.id} className="text-[12px] leading-snug">
                      <span className="line-clamp-1 text-emerald-50/80">{i.title}</span>
                      <span className="text-[11px] text-emerald-100/40">
                        {i.source} · <span className={i.attack ? "text-green-300/80" : "text-amber-200/80"}>{i.attack ?? "à qualifier"}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <div className="rounded-[20px] border border-emerald-300/10 bg-[#0b1611]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_24px_60px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl px-4 py-2.5 text-right text-[12px] text-emerald-100/70">
          <div>
            Entreprise de démonstration : <span className="font-semibold text-white">{companyName}</span> (fictive)
          </div>
          {shown && (
            <div className="mt-0.5 text-emerald-100/40">
              {offline ? "Explications : textes types (sans clé Claude)" : `Modèle : ${shown.runs[0]?.model ?? "—"}`} · score : formule des règles
            </div>
          )}
        </div>
      </header>

      {/* Lancer une attaque */}
      <section className="absolute bottom-5 left-5 z-20 w-[min(340px,calc(100%-2.5rem))] rounded-[20px] border border-emerald-300/10 bg-[#0b1611]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_24px_60px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl p-4 sm:bottom-7 sm:left-7">
        <h2 className="text-[15px] font-medium">Lancer une attaque</h2>
        <p className="mt-1 text-[12px] text-emerald-100/50">Un vrai mail arrive chez {companyName} ; les 7 agents l&apos;analysent devant vous.</p>
        <div className="mt-3 grid gap-2">
          {SCENARIO_BUTTONS.map((s) => (
            <button
              key={s.key}
              type="button"
              disabled={busy}
              onClick={() => void launch(s.key)}
              className="group flex items-center gap-3 rounded-2xl border border-emerald-300/10 bg-[#0f1d16]/80 px-3 py-2.5 text-left transition hover:border-green-400/50 hover:bg-green-400/[0.06] hover:shadow-[0_0_24px_-6px_rgba(74,222,128,0.5)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-green-400/20 bg-green-400/[0.07] text-green-400 transition group-hover:shadow-[0_0_16px_rgba(74,222,128,0.45)]">
                {launching === s.key ? <Loader2 className="size-[18px] animate-spin" /> : <s.icon className="size-[18px]" />}
              </span>
              <span>
                <span className="block text-[14px] font-medium">{s.label}</span>
                <span className="block text-[12px] text-emerald-100/45">{s.hint}</span>
              </span>
            </button>
          ))}
        </div>
        {error && <p className="mt-3 text-[12px] text-red-300">{error}</p>}
      </section>

      {/* Fil en direct */}
      <aside className="absolute right-5 top-28 bottom-5 z-20 hidden w-[380px] flex-col rounded-[20px] border border-emerald-300/10 bg-[#0b1611]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_24px_60px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl md:flex sm:right-7 sm:bottom-7">
        <div className="border-b border-emerald-300/10 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-medium">Fil de l&apos;analyse</h2>
            {(running || waitingNew) && (
              <span className="flex items-center gap-1.5 rounded-full border border-green-400/25 bg-green-400/10 px-2 py-0.5 text-[12px] text-green-400">
                <span className="size-1.5 animate-pulse rounded-full bg-green-400 shadow-[0_0_8px_#4ade80]" /> en direct
              </span>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-[13px] text-emerald-50/85">{waitingNew ? "Mail reçu : le chef d'orchestre le prend en charge…" : (shown?.title ?? "Lancez une attaque pour commencer.")}</p>
          {shown && (
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-emerald-100/45">
              <span>
                Tâches : {tasksDone}/{shown.tasks.length}
              </span>
              <span>Appels d&apos;outils : {shown.toolCalls.length}</span>
              {denied > 0 && <span className="text-amber-300">refusés : {denied}</span>}
              {duration != null && <span>Durée : {duration.toFixed(1)} s</span>}
            </div>
          )}
        </div>
        <div ref={feed} className="flex-1 space-y-2 overflow-y-auto p-4">
          {(shown?.steps ?? []).map((s) => {
            const a = label(s.agent);
            const Icon = s.outcome === "fail" ? XCircle : s.outcome === "warn" ? AlertTriangle : s.outcome === "pass" ? CheckCircle2 : Info;
            return (
              <div key={s.id} className="animate-in fade-in slide-in-from-bottom-1 flex gap-2.5 rounded-xl border border-emerald-300/[0.06] bg-white/[0.02] px-2.5 py-2 text-[13px] duration-300">
                <Icon className="mt-0.5 size-4 shrink-0" style={{ color: outcomeColor(s.outcome, s.agent) }} />
                <div>
                  <span className="font-medium" style={{ color: a.color }}>
                    {a.name}
                  </span>
                  {s.weight > 0 && <span className="ml-1.5 rounded bg-red-500/15 px-1 text-[11px] text-red-300">+{s.weight}</span>}
                  <div className="text-emerald-50/75">{s.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Résultat */}
      {shown && shown.status !== "running" && (
        <section className="absolute bottom-5 left-1/2 z-20 w-[min(520px,calc(100%-2.5rem))] -translate-x-1/2 rounded-[20px] border border-emerald-300/10 bg-[#0b1611]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_24px_60px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl p-5 max-md:hidden sm:bottom-7 lg:left-[calc(50%-40px)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className={`text-lg font-semibold ${incomplete ? "text-amber-300" : (LEVEL_TEXT[shown.level ?? "none"]?.className ?? "")}`}>
                {incomplete ? "Analyse incomplète — vérification humaine" : (LEVEL_TEXT[shown.level ?? "none"]?.label ?? "—")}
              </div>
              {shown.attack && <div className="mt-1 inline-flex rounded-full border border-green-400/20 bg-green-400/10 px-2 py-0.5 text-[12px] text-green-300">{shown.attack.name_fr}</div>}
            </div>
            <div className="text-right">
              <div className="text-[40px] font-light leading-none tabular-nums tracking-tight">{shown.score ?? "—"}</div>
              <div className="mt-1 text-[11px] text-emerald-100/45">/100 · règles</div>
            </div>
          </div>
          {shown.summary && <p className="mt-3 text-[13px] text-emerald-50/80">{shown.summary}</p>}
          {shown.recommendation && <p className="mt-2 text-[13px] font-medium text-green-300">→ {shown.recommendation}</p>}
          <div className="mt-3 flex items-center gap-2 text-[12px]">
            {shown.alert ? (
              <span className="flex items-center gap-1.5 text-orange-300">
                <ShieldAlert className="size-4" /> Alerte envoyée aux bonnes personnes de l&apos;équipe
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-green-400">
                <ShieldCheck className="size-4" /> Aucune alerte : personne n&apos;est dérangé
              </span>
            )}
          </div>
          {shown.proposals.length > 0 && (
            <div className="mt-3 space-y-1.5 border-t border-emerald-300/10 pt-3">
              <div className="text-[11px] uppercase tracking-wide text-emerald-100/45">Propositions des agents</div>
              {shown.proposals.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 text-[13px]">
                  <span>{p.label}</span>
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-400/10 px-2 py-0.5 text-[11px] text-amber-200">
                    <Lock className="size-3" /> en attente d&apos;une personne
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
