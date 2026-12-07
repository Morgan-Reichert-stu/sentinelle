import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { hashToken } from "@/core/network/identity";
import { CATEGORY_LABEL, KIND_LABEL, type ThreatKind } from "@/core/protection/threats";
import { legalDb, limitedByIp } from "@/app/conditions/db";
import { answerDeadline } from "../team";
import { ReviewForm } from "./review-form";

export const metadata: Metadata = { title: "Examiner une contestation", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * EXAMEN D'UNE CONTESTATION PAR L'ÉQUIPE : `/confidentialite/contestation/examen?t=<jeton>`.
 * Le lien est envoyé seulement à l'adresse de l'équipe (DISPUTES_TEAM_EMAIL). Il ne montre jamais
 * la valeur contestée (elle n'est pas conservée) ni qui l'a signalée : seulement les compteurs.
 */
type Dispute = {
  id: string;
  status: string;
  channel: string;
  identifier_kind: ThreatKind | null;
  reason: string;
  requester_name: string;
  requester_email: string;
  created_at: string;
  email_verified_at: string | null;
  decided_at: string | null;
  decision_note: string | null;
  entry_id: string | null;
};
type Entry = { status: string; fraud_reports: number; legit_reports: number; category: string | null; source: string; first_seen: string; last_seen: string };

const STATUS_LABEL: Record<string, string> = {
  open: "Reçue, pas encore examinée",
  in_review: "En examen : inscription suspendue",
  accepted: "Acceptée : inscription retirée",
  rejected: "Rejetée : inscription maintenue",
};

const date = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

async function load(token: string): Promise<{ d: Dispute; entry: Entry | null } | null> {
  if (await limitedByIp("disputeReviewViewIp", 60, 600)) return null;
  const db = legalDb();
  const { data } = await db
    .from("reputation_disputes")
    .select("id, status, channel, identifier_kind, reason, requester_name, requester_email, created_at, email_verified_at, decided_at, decision_note, entry_id")
    .eq("review_token_hash", hashToken(token))
    .maybeSingle();
  if (!data) return null;
  const d = data as Dispute;
  let entry: Entry | null = null;
  if (d.entry_id) {
    const { data: e } = await db
      .from("reputation_entries")
      .select("status, fraud_reports, legit_reports, category, source, first_seen, last_seen")
      .eq("id", d.entry_id)
      .maybeSingle();
    entry = (e as Entry | null) ?? null;
  }
  return { d, entry };
}

export default async function ReviewDisputePage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const token = typeof t === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(t) ? t : null;
  const found = token ? await load(token) : null;

  return (
    <div className="min-h-screen bg-surface-2/60">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-2xl px-4 py-4 sm:px-6"><Logo /></div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <section className="rounded-xl border bg-white p-6">
          <h1 className="text-xl font-semibold text-slate-900">Examiner une contestation</h1>
          {!token || !found ? (
            <p className="mt-2 text-slate-700">Ce lien est invalide ou a expiré. Ouvrez le lien reçu par mail.</p>
          ) : (
            <Details token={token} d={found.d} entry={found.entry} />
          )}
        </section>
      </main>
    </div>
  );
}

/** Plus ancien que `days` jours (calculé côté serveur, à chaque requête). */
function olderThanDays(date: Date, days: number) {
  return Date.now() - date.getTime() > days * 86_400_000;
}

function Details({ token, d, entry }: { token: string; d: Dispute; entry: Entry | null }) {
  const received = new Date(d.email_verified_at ?? d.created_at);
  const late = olderThanDays(received, 20);
  const decided = d.status === "accepted" || d.status === "rejected";
  return (
    <>
      <p className="mt-1 text-slate-700">
        Statut : <span className="font-medium text-slate-900">{STATUS_LABEL[d.status] ?? d.status}</span>
      </p>
      {!decided && (
        <p className={late ? "mt-2 rounded-lg bg-red-50 p-3 font-medium text-red-900" : "mt-2 text-slate-700"}>
          Réponse obligatoire avant le {answerDeadline(received)}{late ? " : délai bientôt dépassé." : "."}
        </p>
      )}
      <dl className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 text-sm">
        <Row label="Reçue le">{date(received.toISOString())} ({d.channel === "public" ? "sans compte, adresse confirmée" : "depuis la console"})</Row>
        <Row label="Demandeur">{d.requester_name} ({d.requester_email})</Row>
        <Row label="Type de valeur">{d.identifier_kind ? KIND_LABEL[d.identifier_kind] : "Non précisé"}</Row>
        <Row label="Motif"><span className="whitespace-pre-line">{d.reason}</span></Row>
        <Row label="Inscription">
          {entry ? (
            <>
              {entry.fraud_reports} signalement(s), {entry.legit_reports} confirmation(s) légitime(s)
              {entry.category ? `, ${CATEGORY_LABEL[entry.category] ?? entry.category}` : ""}. Source : {entry.source}. Vue du {date(entry.first_seen)} au {date(entry.last_seen)}.
            </>
          ) : (
            "Aucune inscription ne correspond (déjà retirée, ou jamais inscrite)."
          )}
        </Row>
        {decided && <Row label="Décision">{d.decided_at ? `${date(d.decided_at)} : ` : ""}{d.decision_note}</Row>}
      </dl>
      {!decided && <ReviewForm token={token} status={d.status === "in_review" ? "in_review" : "open"} />}
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_1fr]">
      <dt className="font-medium text-slate-900">{label}</dt>
      <dd className="text-slate-700">{children}</dd>
    </div>
  );
}
