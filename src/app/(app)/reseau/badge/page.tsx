import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, BadgeCheck, Check, Globe, Lock, MousePointerClick, ShieldAlert } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { MIN_BADGE_LEVEL } from "@/core/badge/badge";
import { partnerProfile } from "@/core/network/registry";
import { CopyButton } from "@/components/badge/copy-button";

export const metadata: Metadata = { title: "Badge pour mon site" };

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

/** Mon entreprise > Badge : le code à poser sur son site, et ce que voient les visiteurs. */
export default async function BadgePage() {
  const session = await getSession();
  const p = await partnerProfile(session.organization.id);
  if (!p) return null;

  if (p.level < MIN_BADGE_LEVEL || !p.slug) {
    return (
      <section className="rounded-xl border bg-card p-6">
        <h2 className="flex items-center gap-2 font-semibold"><Lock className="h-4 w-4 text-slate-400" /> Votre badge n&apos;est pas encore disponible</h2>
        <p className="mt-1 text-sm text-slate-500">Le badge n&apos;est valide que sur des sites dont vous avez prouvé le contrôle. Certifiez d&apos;abord un domaine (Niveau 2).</p>
        <Link href="/reseau/certification" className="mt-4 inline-flex rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Certifier mon domaine</Link>
      </section>
    );
  }

  const snippet = `<div data-sentinelle-badge="${p.slug}"></div>\n<script src="${BASE}/badge.js" async></script>`;

  return (
    <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
      <div className="space-y-6">
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-1 flex items-center gap-2 font-semibold"><BadgeCheck className="h-4 w-4 text-slate-400" /> Le badge « Entreprise vérifiée »</h2>
          <p className="mb-4 text-sm text-slate-500">
            Posez-le sur votre site, vos devis en ligne ou votre page de paiement : vos clients savent qu&apos;ils sont bien chez vous, et un faux site qui le copie se dénonce tout seul.
          </p>
          <p className="mb-2 text-sm font-medium">Code à coller dans votre site (pied de page, page contact, page de paiement) :</p>
          <div className="relative">
            <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 pr-28 text-[12px] leading-relaxed text-slate-100">{snippet}</pre>
            <CopyButton text={snippet} className="absolute right-3 top-3" />
          </div>
          <p className="mt-2 text-xs text-slate-500">Votre prestataire web peut l&apos;installer en deux minutes. Aucune donnée de vos visiteurs n&apos;est collectée.</p>
        </section>

        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><Globe className="h-4 w-4 text-slate-400" /> Sites où le badge est valide</h2>
          <ul className="flex flex-wrap gap-2">
            {p.domains.map((d) => <li key={d} className="rounded-full bg-emerald-50 px-3 py-1.5 font-mono text-sm text-emerald-800 ring-1 ring-emerald-200">{d}</li>)}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            Sous-domaines compris. Pour en ajouter un, prouvez-le dans <Link href="/reseau/certification" className="text-brand-700 hover:underline">Certification</Link>. Fiche publique :{" "}
            <Link href={`/v/${p.slug}`} target="_blank" className="font-mono text-brand-700 hover:underline">{BASE.replace(/^https?:\/\//, "")}/v/{p.slug}</Link>
          </p>
        </section>
      </div>

      <div className="space-y-6">
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-3 font-semibold">Ce que voient vos visiteurs</h2>
          <p className="mb-2 text-[13px] font-medium text-slate-400">Sur {p.domains[0]} (aperçu)</p>
          <BadgePreview ok title="Entreprise vérifiée" text={`${p.name} · Niveau ${p.level} · Sentinelle`} />
          <p className="mb-2 mt-5 text-[13px] font-medium text-slate-400">Copié sur un autre site (aperçu)</p>
          <BadgePreview ok={false} title="Badge non valide sur ce site" text={`Ce site n'appartient pas à ${p.name}. Voir la fiche officielle.`} />
        </section>

        <section className="rounded-xl bg-surface-2/70 p-5 text-sm">
          <p className="mb-2 font-semibold">Pourquoi il est difficile à usurper</p>
          <ul className="space-y-2 text-slate-600">
            <li className="flex gap-2"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> La vérification se fait sur le serveur Sentinelle, d&apos;après le site déclaré par le navigateur du visiteur : une page ne peut pas le falsifier.</li>
            <li className="flex gap-2"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> Copié ailleurs, il s&apos;affiche en rouge : « Badge non valide sur ce site ».</li>
            <li className="flex gap-2"><MousePointerClick className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> Un clic ouvre votre fiche officielle, qui alerte le visiteur s&apos;il vient d&apos;un site qui n&apos;est pas le vôtre.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}

/** Aperçu statique du badge tel que le dessine /badge.js (vert sur un domaine certifié, rouge ailleurs). */
function BadgePreview({ ok, title, text }: { ok: boolean; title: string; text: string }) {
  return (
    <div className={ok ? "inline-flex items-center gap-2.5 rounded-[14px] border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm" : "inline-flex items-center gap-2.5 rounded-[14px] border border-red-300 bg-red-50 px-3.5 py-2.5 shadow-sm"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/sentinelle-mark.svg" width={21} height={24} alt="" aria-hidden="true" />
      <span>
        <span className={ok ? "flex items-center gap-1 text-[13px] font-bold leading-tight text-emerald-700" : "flex items-center gap-1 text-[13px] font-bold leading-tight text-red-700"}>
          {ok ? <Check className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />} {title}
        </span>
        <span className={ok ? "block text-[11px] leading-snug text-slate-600" : "block text-[11px] leading-snug text-red-900"}>{text}</span>
      </span>
    </div>
  );
}
