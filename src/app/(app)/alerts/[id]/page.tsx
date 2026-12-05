import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Landmark, Mail, MonitorPlay } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { latestInvestigations } from "@/core/security/investigations";
import { createClient } from "@/lib/supabase/server";
import { dateTime, eur } from "@/lib/format";
import { maskIban } from "@/lib/iban";
import { InvestigationPanel } from "@/components/security/investigation-panel";
import { PartnerVerification } from "@/components/network/partner-verification";

/** Détail d'une alerte dans la console : contexte + enquête complète + actions. */
export default async function AlertDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await getSession();
  const supabase = await createClient();
  const { data: alert } = await supabase.from("alerts").select("*").eq("id", id).maybeSingle();
  if (!alert || !alert.entity_id) notFound();

  const inv = (await latestInvestigations(alert.entity_type, [alert.entity_id])).get(alert.entity_id);
  let context: React.ReactNode = null;
  let demoHref = "/demo";

  if (alert.entity_type === "email") {
    const { data: e } = await supabase.from("emails").select("from_name, from_address, reply_to, subject, received_at, body_text").eq("id", alert.entity_id).maybeSingle();
    demoHref = `/demo/mail?id=${alert.entity_id}`;
    if (e)
      context = (
        <Context icon={Mail} title="Mail analysé">
          <Row k="Expéditeur">{e.from_name} &lt;{e.from_address}&gt;</Row>
          {e.reply_to && <Row k="Répondre à">{e.reply_to}</Row>}
          <Row k="Objet">{e.subject}</Row>
          <Row k="Reçu le">{dateTime(e.received_at)}</Row>
          <p className="mt-3 line-clamp-6 whitespace-pre-line rounded-xl bg-surface-2/60 p-3 text-[13px] text-slate-600">{e.body_text}</p>
        </Context>
      );
  } else if (alert.entity_type === "payment") {
    const { data: p } = await supabase.from("payments").select("amount, iban, label, status, created_at, counterparties(name)").eq("id", alert.entity_id).maybeSingle();
    demoHref = `/demo/banque?tab=payments&id=${alert.entity_id}`;
    if (p)
      context = (
        <Context icon={Landmark} title="Virement analysé">
          <Row k="Bénéficiaire">{p.counterparties?.name}</Row>
          <Row k="Montant">{eur(p.amount)}</Row>
          <Row k="IBAN">{maskIban(p.iban)}</Row>
          <Row k="Libellé">{p.label ?? "—"}</Row>
          <Row k="Préparé le">{dateTime(p.created_at)}</Row>
        </Context>
      );
  }

  return (
    <div className="px-6 py-6 xl:px-8">
      <Link href="/alerts" className="mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-slate-600 hover:bg-surface-2">
        <ArrowLeft className="h-4 w-4" /> Alertes
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-normal">{alert.title}</h1>
        <Link href={demoHref} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">
          <MonitorPlay className="h-4 w-4" /> Voir dans le bureau simulé
        </Link>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        {inv ? (
          <InvestigationPanel inv={inv} returnTo={`/alerts/${alert.id}`}>
            <PartnerVerification alertId={alert.id} returnTo={`/alerts/${alert.id}`} />
          </InvestigationPanel>
        ) : (
          <p className="text-sm text-slate-500">Enquête introuvable.</p>
        )}
        {context}
      </div>
    </div>
  );
}

function Context({ icon: Icon, title, children }: { icon: typeof Mail; title: string; children: React.ReactNode }) {
  return (
    <section className="h-fit rounded-2xl border border-slate-200 p-5">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold"><Icon className="h-4 w-4 text-slate-400" />{title}</h2>
      {children}
    </section>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-1 text-sm">
      <span className="w-28 shrink-0 text-slate-500">{k}</span>
      <span className="min-w-0 flex-1 break-words text-slate-800">{children}</span>
    </div>
  );
}
