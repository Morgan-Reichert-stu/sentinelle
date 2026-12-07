import "server-only";
import { runAgentLoop } from "@/ai/core/agent-loop";
import { getClaude } from "@/ai/core/llm";
import { agentPrompt } from "@/ai/prompts";
import { SKILLS } from "@/ai/skills";
import { GUIDE_SITUATIONS, normalizeForSearch, searchText } from "@/core/guide/situations";
import { resilienceParts, resilienceLabel } from "@/core/resilience";
import { quickCheck } from "@/core/verify/quick-check";
import { createAdminClient } from "@/lib/supabase/admin";
import { detectIntent, type Intent } from "./intents";
import { APP_PAGES, isAppHref } from "./pages";
import { numericDate } from "@/lib/format";

/**
 * ASSISTANT SENTINELLE dans la console (repris de la branche « agents », sans WhatsApp ni téléphone).
 *  - Il CONSEILLE et ORIENTE : aucune alerte close, aucun paiement, aucun réglage modifié.
 *  - Il propose des pages ; il n'ouvre une page tout seul que si la personne le demande (« ouvre… »).
 *  - Avec une clé Anthropic : Claude choisit ses outils (src/ai/skills) et rédige ; sinon, réponses par règles.
 */
export type Asker = { organizationId: string; memberId: string; fullName: string };
export type Link = { label: string; href: string };
export type Answer = { text: string; links: Link[]; navigate?: string; suggestions: string[]; engine: "llm" | "rules" };
export type Turn = { role: "user" | "assistant"; text: string };

const firstName = (n: string) => n.split(" ")[0];
const DEFAULT_SUGGESTIONS = ["Qu'est-ce qui m'attend ?", "Vérifier un IBAN", "J'ai payé un fraudeur", "Sommes-nous bien protégés ?"];

/** Limite simple par personne (mémoire de l'instance) : 30 questions par 10 minutes. */
const hits = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(key, list);
  return list.length > 30;
}

function pageFor(pathname: string) {
  if (pathname === "/" || !pathname) return { label: "Accueil", what: "L'état de votre protection, les trois choses à faire et les dernières alertes." };
  return [...APP_PAGES].sort((a, b) => b.href.length - a.href.length).find((p) => pathname.startsWith(p.href)) ?? null;
}

async function compose(asker: Asker, intent: Intent, pathname: string): Promise<Answer> {
  const org = asker.organizationId;
  const base = { engine: "rules" as const, suggestions: DEFAULT_SUGGESTIONS };
  switch (intent.kind) {
    case "greeting":
      return {
        ...base,
        links: [],
        text: `Bonjour ${firstName(asker.fullName)}. Je peux vérifier un IBAN, une adresse, un numéro ou un site (collez-le ici), vous dire ce qui vous attend, vous guider si vous pensez être victime d'une fraude, et vous emmener au bon endroit de l'application. Je conseille seulement : les décisions restent les vôtres.`,
      };
    case "incident":
      return {
        ...base,
        links: [{ label: "Procédure d'urgence", href: "/urgence" }],
        suggestions: ["Ouvre la procédure d'urgence", "Qu'est-ce qui m'attend ?"],
        text:
          "Agissez tout de suite, dans cet ordre. 1. Appelez votre banque maintenant (numéro du contrat ou au dos de la carte, jamais celui d'un mail) et demandez le rappel des fonds. 2. Si vous avez saisi un mot de passe, changez-le depuis un autre appareil. 3. Ne supprimez rien : les mails servent de preuves. 4. Déposez plainte ; l'aide officielle est sur cybermalveillance.gouv.fr. 5. Prévenez votre dirigeant. La procédure d'urgence vous guide pas à pas et prépare le dossier de preuves.",
      };
    case "check": {
      const r = await quickCheck(org, intent.value);
      if ("error" in r) return { ...base, links: [], text: r.error };
      const word = r.verdict === "danger" ? "Danger" : r.verdict === "caution" ? "Non vérifié" : "Connu et vérifié";
      const reasons = r.reasons.slice(0, 3).map((x) => x.text).join(" ");
      const call = r.callback && r.verdict !== "ok" ? ` Rappelez ${r.callback.name} au ${r.callback.phone} (numéro enregistré, jamais celui du message).` : "";
      return { ...base, links: [{ label: "Ouvrir « Vérifier »", href: "/verifier" }], text: `${word} : ${r.title}. ${reasons}${call}` };
    }
    case "todo": {
      const { data } = await createAdminClient().from("alerts").select("id, level, title").eq("organization_id", org).eq("status", "open").order("created_at", { ascending: false }).limit(30);
      const alerts = data ?? [];
      if (!alerts.length) return { ...base, links: [], text: "Rien en attente : aucune alerte ouverte." };
      const serious = alerts.filter((a) => a.level === "critical" || a.level === "high");
      const top = (serious[0] ?? alerts[0])!;
      return {
        ...base,
        links: [{ label: "Ouvrir « À traiter »", href: "/a-traiter" }, { label: top.title.slice(0, 48), href: `/a-traiter?item=alert:${top.id}` }],
        text: `${alerts.length} alerte${alerts.length > 1 ? "s" : ""} ouverte${alerts.length > 1 ? "s" : ""}, dont ${serious.length} à risque élevé ou critique. La plus importante : « ${top.title} ».`,
      };
    }
    case "protection": {
      const r = await resilienceParts(createAdminClient(), org);
      const next = r.level < 4 ? { label: "Terminer la certification", href: "/reseau/certification" } : r.openAlerts ? { label: "Traiter les alertes", href: "/a-traiter" } : { label: "Inviter vos fournisseurs", href: "/partenaires" };
      return { ...base, links: [next], text: `Votre niveau de protection : ${resilienceLabel(r.score).label.toLowerCase()}. Certification au Niveau ${r.level} sur 4, ${r.openAlerts} alerte${r.openAlerts > 1 ? "s" : ""} ouverte${r.openAlerts > 1 ? "s" : ""}. Le plus utile maintenant : ${next.label.toLowerCase()}.` };
    }
    case "go":
      return { ...base, links: [{ label: intent.page.label, href: intent.page.href }], navigate: intent.page.href, text: `J'ouvre « ${intent.page.label} ». ${intent.page.what}` };
    case "howto":
      return { ...base, links: intent.pages.map((p) => ({ label: p.label, href: p.href })), text: `Cela se passe dans « ${intent.pages[0].label} » : ${intent.pages[0].what.charAt(0).toLowerCase()}${intent.pages[0].what.slice(1)}` };
    case "page_help": {
      const p = pageFor(pathname);
      return { ...base, links: [], text: p ? `Vous êtes sur « ${p.label} ». ${p.what}` : "Je ne connais pas encore cette page. Dites-moi ce que vous voulez faire, je vous y emmène." };
    }
    case "guide":
    case "unknown": {
      const q = normalizeForSearch(intent.kind === "guide" ? intent.topic : intent.query);
      const words = q.split(/\s+/).filter((w) => w.length > 3);
      const best = GUIDE_SITUATIONS.map((s) => ({ s, n: words.filter((w) => searchText(s).includes(w)).length })).sort((a, b) => b.n - a.n)[0];
      if (best?.n) {
        const s = best.s;
        return { ...base, links: [{ label: s.shortTitle, href: `/guide/${s.slug}` }, ...(s.consoleLink ? [s.consoleLink] : [])], text: `${s.oneLiner} Le bon réflexe : ${s.steps[0]?.text.charAt(0).toLowerCase()}${s.steps[0]?.text.slice(1)}` };
      }
      return { ...base, links: [{ label: "Que faire si… ?", href: "/guide" }], text: "Je n'ai pas bien compris. Vous pouvez coller un IBAN, une adresse ou un numéro à vérifier, me demander ce qui vous attend, ou me dire ce que vous voulez faire (« inviter un fournisseur », « changer mon RIB »)." };
    }
  }
}

export async function answer(asker: Asker, history: Turn[], pathname: string): Promise<Answer> {
  const question = history.at(-1)?.text.trim().slice(0, 800) ?? "";
  if (!question) return compose(asker, { kind: "greeting" }, pathname);
  if (limited(asker.memberId)) return { text: "Beaucoup de questions d'un coup : réessayez dans quelques minutes.", links: [], suggestions: [], engine: "rules" };
  const intent = detectIntent(question);
  // Urgence, vérification d'identifiant et navigation demandée : réponse par règles, immédiate et sûre
  if (!getClaude() || intent.kind === "incident" || intent.kind === "go" || intent.kind === "check") return compose(asker, intent, pathname);

  const page = pageFor(pathname);
  const res = await runAgentLoop({
    system: agentPrompt("assistant"),
    extraSystem: `La personne s'appelle ${firstName(asker.fullName)}. Elle est sur la page « ${page?.label ?? pathname} ». Date : ${numericDate(new Date())}.`,
    messages: history.slice(-8).map((t) => ({ role: t.role, content: t.text.slice(0, 800) })),
    skills: SKILLS,
    ctx: { organizationId: asker.organizationId, agent: "assistant", actor: { memberId: asker.memberId, fullName: asker.fullName } },
  });
  if (!res) return compose(asker, intent, pathname);
  // Liens : uniquement des pages internes renvoyées par les outils
  const links: Link[] = [];
  const add = (label: string, href: string) => { if (isAppHref(href) && !links.some((l) => l.href === href) && links.length < 3) links.push({ label: label.slice(0, 48), href }); };
  for (const c of res.calls) {
    const r = c.result as Record<string, unknown> | null;
    if (!c.ok || !r) continue;
    if (Array.isArray(r.pages)) for (const p of r.pages as { label: string; href: string }[]) add(p.label, p.href);
    if (typeof r.page === "string") add(String(r.title ?? "Ouvrir"), r.page);
    if (Array.isArray(r.latest)) for (const a of (r.latest as { title: string; page: string }[]).slice(0, 2)) add(a.title, a.page);
  }
  return { text: res.text.replace(/[*#`]/g, ""), links, suggestions: DEFAULT_SUGGESTIONS, engine: "llm" };
}
