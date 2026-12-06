import Link from "next/link";
import { AgentProposals } from "@/components/inbox/agent-proposals";
import { BellRing, Landmark, Mail, MonitorPlay, FileText } from "lucide-react";
import { latestInvestigations } from "@/core/security/investigations";
import { createClient } from "@/lib/supabase/server";
import { dateTime, eur } from "@/lib/format";
import { maskIban } from "@/lib/iban";
import { InvestigationPanel } from "@/components/security/investigation-panel";
import { PartnerVerification } from "@/components/network/partner-verification";
import { LearnMoreLink } from "@/components/guide/learn-more-link";
import { guideSlugForAlert } from "@/core/guide/situations";

/** Détail d'une alerte : l'analyse (avec l'action « Vérifier ») puis le contexte. */
export async function AlertDetail({ alertId, returnTo }: { alertId: string; returnTo: string }) {
  const supabase = await createClient();
  const { data: alert } = await supabase.from("alerts").select("*").eq("id", alertId).maybeSingle();
  if (!alert?.entity_id) return <p className="text-sm text-slate-500">Alerte introuvable.</p>;

  const inv = (await latestInvestigations(alert.entity_type, [alert.entity_id])).get(alert.entity_id);
  let context: React.ReactNode = null;
  let demoHref = "/demo";

  if (alert.entity_type === "email") {
    const { data: e } = await supabase.from("emails").select("from_name, from_address, reply_to, subject, received_at, body_text").eq("id", alert.entity_id).maybeSingle();
    demoHref = `/demo/mail?id=${alert.entity_id}`;
    if (e)
      context = (
        <Context icon={Mail} title="Le mail analysé">
          <Row k="Expéditeur">{e.from_name} &lt;{e.from_address}&gt;</Row>
          {e.reply_to && <Row k="Répondre à">{e.reply_to}</Row>}
          <Row k="Objet">{e.subject}</Row>
          <Row k="Reçu le">{dateTime(e.received_at)}</Row>
          <details className="mt-2 text-[13px] text-slate-600">
            <summary className="cursor-pointer text-xs font-medium text-brand-700">Afficher le message</summary>
            <p className="mt-2 whitespace-pre-line rounded-xl bg-surface-2/60 p-3">{e.body_text}</p>
          </details>
        </Context>
      );
  } else if (alert.entity_type === "payment") {
    const { data: p } = await supabase.from("payments").select("amount, iban, label, created_at, counterparties(name)").eq("id", alert.entity_id).maybeSingle();
    demoHref = `/demo/banque?tab=payments&id=${alert.entity_id}`;
    if (p)
      context = (
        <Context icon={Landmark} title="Le virement analysé">
          <Row k="Bénéficiaire">{p.counterparties?.name}</Row>
          <Row k="Montant">{eur(p.amount)}</Row>
          <Row k="IBAN">{maskIban(p.iban)}</Row>
          <Row k="Libellé">{p.label ?? "—"}</Row>
          <Row k="Préparé le">{dateTime(p.created_at)}</Row>
        </Context>
      );
  } else if (alert.entity_type === "invoice") {
    const { data: f } = await supabase.from("invoices").select("external_number, issue_date, due_date, total_ttc, payment_iban, platform, counterparties(name)").eq("id", alert.entity_id).maybeSingle();
    demoHref = `/demo/factures?id=${alert.entity_id}`;
    if (f)
      context = (
        <Context icon={Landmark} title="La facture électronique analysée">
          <Row k="Fournisseur">{f.counterparties?.name}</Row>
          <Row k="Numéro">{f.external_number}</Row>
          <Row k="Montant">{eur(f.total_ttc)}</Row>
          <Row k="IBAN demandé">{f.payment_iban ? maskIban(f.payment_iban) : "—"}</Row>
          <Row k="Reçue via">{f.platform ?? "—"}</Row>
          {f.due_date && <Row k="Échéance">{new Date(f.due_date).toLocaleDateString("fr-FR")}</Row>}
        </Context>
      );
  } else if (alert.entity_type === "honeypot") {
    const { data: t } = await supabase.from("honeypots").select("kind, label, hits, created_at").eq("id", alert.entity_id).maybeSingle();
    const { data: last } = await supabase.from("honeypot_hits").select("occurred_at, details").eq("honeypot_id", alert.entity_id).order("occurred_at", { ascending: false }).limit(1).maybeSingle();
    demoHref = "/protection/pieges";
    if (t)
      context = (
        <Context icon={Landmark} title="Le piège déclenché">
          <Row k="Piège">{t.kind === "link" ? "Lien piège" : t.kind === "email" ? "Adresse piège" : "IBAN leurre"} · {t.label}</Row>
          <Row k="Posé le">{dateTime(t.created_at)}</Row>
          <Row k="Déclenchements">{t.hits}</Row>
          {last && <Row k="Dernier">{dateTime(last.occurred_at)}{(last.details as { browser?: string })?.browser ? ` · ${(last.details as { browser?: string }).browser!.slice(0, 60)}` : ""}</Row>}
        </Context>
      );
  } else if (alert.entity_type === "bank_account") {
    const { data: b } = await supabase.from("bank_accounts").select("iban, bank_name, holder_name, source, created_at, counterparties(name)").eq("id", alert.entity_id).maybeSingle();
    const { data: refs } = await supabase.from("external_refs").select("provider").eq("entity_type", "bank_account").eq("entity_id", alert.entity_id).limit(1);
    demoHref = "/partenaires";
    if (b)
      context = (
        <Context icon={Landmark} title="Les coordonnées reçues">
          <Row k="Tiers">{b.counterparties?.name}</Row>
          <Row k="Nouvel IBAN">{maskIban(b.iban)}</Row>
          <Row k="Banque">{b.bank_name ?? "—"}{b.holder_name ? ` · titulaire : ${b.holder_name}` : ""}</Row>
          <Row k="Provenance">{refs?.[0]?.provider ? `Outil connecté « ${refs[0].provider} »` : b.source === "api" ? "API Sentinelle" : b.source}</Row>
          <Row k="Reçu le">{dateTime(b.created_at)}</Row>
        </Context>
      );
  }

  return (
    <div className="space-y-5">
      {inv ? (
        <InvestigationPanel inv={inv} returnTo={returnTo}>
          <PartnerVerification alertId={alert.id} returnTo={returnTo} />
        </InvestigationPanel>
      ) : (
        <p className="text-sm text-slate-500">Analyse introuvable.</p>
      )}
      <AgentProposals alertId={alert.id} />
      {/* Comprendre la situation et quoi faire : guide public « Que faire si… ? » */}
      <GuideLink alert={alert} />
      <Recipients alertId={alert.id} category={alert.category} />
      {context}
      <Link href={`/alerts/${alert.id}/preuves`} className="mr-5 inline-flex items-center gap-2 text-sm font-medium text-brand-700 hover:underline">
        <FileText className="h-4 w-4" /> Dossier de preuves
      </Link>
      <Link href={demoHref} className="inline-flex items-center gap-2 text-sm font-medium text-brand-700 hover:underline">
        <MonitorPlay className="h-4 w-4" /> Voir dans le bureau simulé
      </Link>
      <Link href={`/urgence?alert=${alert.id}`} className="ml-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-red-700 hover:underline">
        J&apos;ai déjà payé ? → Procédure d&apos;urgence
      </Link>
      <Link href={`/alerts/${alert.id}/preuves`} className="ml-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 hover:underline">
        Dossier de preuves (PDF, CSV)
      </Link>
    </div>
  );
}

function Context({ icon: Icon, title, children }: { icon: typeof Mail; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 p-5">
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Icon className="h-4 w-4 text-slate-400" />{title}</h3>
      {children}
    </section>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-1.5 text-sm sm:flex-row sm:gap-3 sm:py-1">
      <span className="text-xs text-slate-500 sm:w-28 sm:shrink-0 sm:text-sm">{k}</span>
      <span className="min-w-0 flex-1 break-words text-slate-800">{children}</span>
    </div>
  );
}

const CATEGORY: Record<string, string> = {
  fake_rib: "Faux changement de RIB",
  ceo_fraud: "Fraude au président",
  phishing: "Hameçonnage",
  lookalike: "Domaine sosie",
  partner_request: "Demande d'un partenaire",
};

/** Qui a été prévenu, et pourquoi (Réglages > Équipe > Qui reçoit quelles alertes). */
async function Recipients({ alertId, category }: { alertId: string; category: string | null }) {
  const supabase = await createClient();
  const { data } = await supabase.from("alert_recipients").select("reason, organization_members!alert_recipients_member_id_fkey(full_name, job_title)").eq("alert_id", alertId).order("created_at");
  if (!data?.length) return null;
  return (
    <section className="rounded-2xl border border-slate-200 p-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><BellRing className="h-4 w-4 text-slate-400" /> Personnes prévenues</h3>
        {category && <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-slate-600">Catégorie : {CATEGORY[category] ?? category}</span>}
      </div>
      <ul className="space-y-1.5">
        {data.map((r, i) => (
          <li key={i} className="flex flex-col text-sm sm:flex-row sm:items-baseline sm:gap-2">
            <span className="font-medium text-slate-800">{r.organization_members?.full_name}</span>
            <span className="text-xs text-slate-500">{r.reason}</span>
          </li>
        ))}
      </ul>
      <Link href="/settings/equipe" className="mt-2 inline-block text-xs font-medium text-brand-700 hover:underline">Changer les destinataires</Link>
    </section>
  );
}

/** Lien vers la fiche du guide correspondant à l'alerte (catégorie, puis règles, puis titre). */
async function GuideLink({ alert }: { alert: { investigation_id: string; category: string | null; title: string } }) {
  const supabase = await createClient();
  const { data: steps } = await supabase.from("investigation_steps").select("detail").eq("investigation_id", alert.investigation_id).gt("weight", 0);
  const ruleCodes = (steps ?? []).map((s) => (s.detail as { rule?: string } | null)?.rule).filter((r): r is string => !!r);
  const slug = guideSlugForAlert({ category: alert.category, ruleCodes, title: alert.title });
  if (!slug) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-50/60 px-4 py-3 text-sm text-brand-900">
      <span>Comprendre cette arnaque et les bons réflexes, en 2 minutes.</span>
      <LearnMoreLink slug={slug} />
    </div>
  );
}
