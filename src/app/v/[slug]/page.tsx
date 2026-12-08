import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AlertTriangle, BadgeCheck, CheckCircle2, Circle, Globe, Handshake, Info, Lock, ShieldCheck, Users } from "lucide-react";
import { badgeProfile, hostMatches, lastVerification, MIN_BADGE_LEVEL } from "@/core/badge/badge";
import { LEVELS } from "@/core/network/levels";
import { longDate } from "@/lib/format";
import { Logo } from "@/components/logo";
import { LevelBadge } from "@/components/network/level-badge";
import { cn } from "@/components/ui";
import { createAdminClient } from "@/lib/supabase/admin";
import { ReportForm } from "@/components/moderation/report-form";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await badgeProfile((await params).slug);
  if (p && (await isPublicLocked(p.id))) return { title: "Fiche en cours de vérification" };
  return { title: p ? `${p.name} · Fiche vérifiée` : "Fiche introuvable" };
}

/**
 * Site d'où vient le visiteur, d'après son navigateur (en-tête Referer).
 * - Pas de Referer : on ne sait pas → message neutre (« vérifiez l'adresse »), JAMAIS une validation.
 * - Referer = Sentinelle elle-même : on ne sait pas non plus de quel site vient le visiteur.
 */
async function visitorFrom() {
  const h = await headers();
  const referer = h.get("referer");
  if (!referer) return null;
  let refHost: string;
  let host: string;
  try {
    const u = new URL(referer);
    refHost = u.host.toLowerCase();
    host = u.hostname;
  } catch {
    return null;
  }
  const requestHost = h.get("host");
  const self = new Set([process.env.NEXT_PUBLIC_APP_URL, process.env.APP_URL, "http://localhost:3000"].flatMap((u) => { try { return u ? [new URL(u).host.toLowerCase()] : []; } catch { return []; } }));
  if (requestHost) self.add(requestHost.toLowerCase());
  return self.has(refHost) ? null : host;
}

/**
 * Fiche verrouillée par l'équipe Sentinelle pendant une contestation (migration 0037). Requête séparée : si la colonne
 * n'existe pas encore, l'erreur est ignorée et la fiche s'affiche normalement.
 */
async function isPublicLocked(orgId: string): Promise<boolean> {
  const { data, error } = await createAdminClient().from("organizations").select("public_locked").eq("id", orgId).maybeSingle();
  return !error && !!(data as { public_locked?: boolean } | null)?.public_locked;
}

/** Message neutre : ni le contenu de la fiche, ni le motif, ni une validation. */
function LockedProfile() {
  return (
    <div className="min-h-screen bg-surface-2/60">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Logo />
          <span className="flex items-center gap-1.5 text-xs text-slate-500"><Lock className="h-3.5 w-3.5" /> Registre de confiance des entreprises</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-8">
        <section aria-labelledby="locked-title" className="rounded-xl border bg-white p-6">
          <h1 id="locked-title" className="flex items-center gap-2 text-xl font-semibold text-slate-900"><Info className="h-6 w-6 text-slate-500" /> Fiche en cours de vérification</h1>
          <p className="mt-3 text-sm text-slate-700">
            Les informations de cette entreprise sont en cours de vérification par l&apos;équipe Sentinelle. Elles ne peuvent pas être consultées pour le moment.
          </p>
          <p className="mt-2 text-sm text-slate-700">
            En attendant, ne vous fiez pas à un badge affiché sur un site : contactez l&apos;entreprise par un moyen que vous connaissez déjà avant tout paiement.
          </p>
        </section>
      </main>
    </div>
  );
}

/**
 * FICHE OFFICIELLE (publique) — là où mène le badge « Entreprise vérifiée ».
 * Elle est servie par Sentinelle : c'est ici, pas sur le site de l'entreprise,
 * que l'on vérifie. Aucune donnée sensible (IBAN, contacts) n'y figure.
 */
export default async function VerifiedProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await badgeProfile(slug);
  if (!p) notFound();
  if (await isPublicLocked(p.id)) return <LockedProfile />;
  const from = await visitorFrom();
  const verifiedAt = await lastVerification(p.id);
  const eligible = p.level >= MIN_BADGE_LEVEL;
  const official = from ? hostMatches(from, p.domains) : null;
  const trust = await trustNetwork(p.id);

  return (
    <div className="min-h-screen bg-surface-2/60">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Logo />
          <span className="flex items-center gap-1.5 text-xs text-slate-500"><Lock className="h-3.5 w-3.5" /> Registre de confiance des entreprises</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-6 py-8">
        {/* D'où vient le visiteur */}
        {from && official === false && (
          <section role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 p-5 text-red-900">
            <p className="flex items-center gap-2 text-lg font-semibold"><AlertTriangle className="h-6 w-6" /> Attention : ce site n&apos;appartient pas à {p.name}</p>
            <p className="mt-2 text-sm">
              Vous arrivez de <span className="rounded bg-white px-1.5 py-0.5 font-mono font-semibold">{from}</span>, qui ne fait pas partie des sites officiels de cette entreprise.
              Son badge a été copié : c&apos;est un signe fréquent d&apos;usurpation.
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
              <li>N&apos;effectuez aucun paiement et ne saisissez aucun identifiant sur ce site.</li>
              <li>Contactez {p.name} par un moyen que vous connaissez déjà, jamais celui indiqué sur ce site.</li>
            </ul>
          </section>
        )}
        {from && official && (
          <section className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0" />
            <p>
              <span className="font-semibold">Vous venez bien d&apos;un site officiel de {p.name}</span>{" "}
              (<span className="font-mono">{from}</span>). Le badge que vous avez vu est authentique.
            </p>
          </section>
        )}
        {!from && (
          <section className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
            <p>Vérifiez que l&apos;adresse du site que vous consultiez figure dans la liste des <span className="font-semibold">sites officiels</span> ci-dessous. Sinon, ne lui faites pas confiance.</p>
          </section>
        )}

        {/* Identité */}
        <section className="rounded-xl border bg-white p-6">
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex-1">
              <p className="text-[13px] font-medium text-slate-400">Fiche officielle</p>
              <h1 className="mt-1 text-2xl font-semibold">{p.name}</h1>
              <p className="mt-1 text-sm text-slate-500">
                {p.siren && <>SIREN {p.siren.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3")}</>}
                {p.address && <> · {p.address}</>}
              </p>
            </div>
            <LevelBadge level={p.level} size="md" />
          </div>
          {!eligible && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Cette entreprise n&apos;a pas encore prouvé ses domaines : son badge n&apos;est pas actif.</p>}

          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {LEVELS.slice(1).map((l) => {
              const done = l.level <= p.level;
              return (
                <li key={l.level} className={cn("flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-sm", done ? "bg-emerald-50/70" : "bg-slate-50 text-slate-400")}>
                  {done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0" />}
                  <span>
                    <span className={cn("block font-medium", done && "text-slate-800")}>{l.name}</span>
                    <span className="text-xs">{l.description}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          {verifiedAt && <p className="mt-3 text-xs text-slate-400">Dernière preuve vérifiée le {longDate(verifiedAt)}.</p>}
        </section>

        {/* Confiance mutuelle : la preuve sociale du réseau (chiffres uniquement) */}
        <section className="rounded-xl border bg-white p-6">
          <h2 className="flex items-center gap-2 font-semibold"><Handshake className="h-4 w-4 text-slate-400" /> Ils lui font confiance</h2>
          <div className="stagger mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-emerald-50/70 p-4">
              <p className="text-2xl font-semibold tabular-nums text-emerald-800">{trust.customers}</p>
              <p className="text-xs text-emerald-900">entreprise{trust.customers > 1 ? "s" : ""} vérifie{trust.customers > 1 ? "nt" : ""} ses mails et IBAN via Sentinelle</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-2xl font-semibold tabular-nums text-slate-900">{trust.suppliers}</p>
              <p className="text-xs text-slate-600">fournisseur{trust.suppliers > 1 ? "s" : ""} qu&apos;elle vérifie elle-même sur le réseau</p>
            </div>
            <div className="rounded-xl bg-brand-50/70 p-4">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-brand-900"><Users className="h-4 w-4" /> {trust.attesters.length ? "Identité attestée" : "Identité prouvée par l'entreprise"}</p>
              <p className="mt-1 text-xs text-brand-900/80">{trust.attesters.length ? `par ${trust.attesters.join(" et ")}` : "Chaque preuve a été vérifiée par Sentinelle."}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">Chiffres seulement : Sentinelle ne publie jamais le nom de ses clients ni de ses partenaires.</p>
        </section>

        {/* Sites officiels */}
        <section className="rounded-xl border bg-white p-6">
          <h2 className="flex items-center gap-2 font-semibold"><Globe className="h-4 w-4 text-slate-400" /> Sites officiels</h2>
          <p className="mb-3 text-sm text-slate-500">Domaines dont {p.name} a prouvé le contrôle. Le badge n&apos;est valide que sur ces sites.</p>
          <ul className="flex flex-wrap gap-2">
            {p.domains.map((d) => (
              <li key={d} className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-sm ring-1", from && hostMatches(from, [d]) ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-50 ring-slate-200")}>
                <BadgeCheck className="h-4 w-4 text-emerald-600" /> {d}
              </li>
            ))}
            {!p.domains.length && <li className="text-sm text-slate-500">Aucun domaine prouvé pour l&apos;instant.</li>}
          </ul>
          <p className="mt-4 text-xs text-slate-500">Coordonnées bancaires et contacts : visibles uniquement par les partenaires reliés à {p.name} sur Sentinelle.</p>
        </section>

        {/* Pédagogie */}
        <section className="rounded-xl bg-brand-50/60 p-6 text-sm text-brand-950">
          <p className="font-semibold">Comment reconnaître un vrai badge Sentinelle</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>Cliquez dessus : il doit ouvrir une fiche sur le site de Sentinelle, comme celle-ci.</li>
            <li>Vérifiez que le site que vous quittiez figure dans les « Sites officiels ».</li>
            <li>Une simple image qui ne mène nulle part n&apos;est pas un badge : méfiez-vous.</li>
          </ol>
        </section>

        {/* Signalement discret par la communauté (confidentiel, examiné par l'équipe Sentinelle) */}
        <div className="pt-2">
          <ReportForm slug={slug} origin="public_page" name={p.name} />
        </div>
      </main>
    </div>
  );
}

const ATTESTER_LABEL: Record<string, string> = { accountant: "un cabinet d'expertise comptable", insurer: "un assureur", bank: "sa banque" };

/** Combien d'entreprises s'appuient sur cette fiche (agrégats uniquement, aucun nom). */
async function trustNetwork(orgId: string) {
  const db = createAdminClient();
  const [{ count: customers }, { count: suppliers }, { data: portfolios }] = await Promise.all([
    db.from("org_relationships").select("*", { count: "exact", head: true }).eq("supplier_org_id", orgId).eq("status", "active"),
    db.from("org_relationships").select("*", { count: "exact", head: true }).eq("customer_org_id", orgId).eq("status", "active"),
    db.from("partner_portfolios").select("partner_org_id").eq("client_org_id", orgId).eq("status", "active").eq("attest_identity", true),
  ]);
  const ids = (portfolios ?? []).map((p) => p.partner_org_id);
  const { data: kinds } = ids.length ? await db.from("organizations").select("kind").in("id", ids) : { data: [] as { kind: string }[] };
  const attesters = [...new Set((kinds ?? []).map((k) => ATTESTER_LABEL[k.kind]).filter(Boolean))];
  return { customers: customers ?? 0, suppliers: suppliers ?? 0, attesters };
}
