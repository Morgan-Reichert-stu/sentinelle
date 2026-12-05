import { AlertTriangle, BadgeCheck, Lock, Network, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { MadeInFrance } from "@/components/made-in-france";
import { createAdminClient } from "@/lib/supabase/admin";

/** Chiffres réels du réseau (agrégats uniquement, aucune donnée d'entreprise). */
async function networkStats() {
  try {
    const db = createAdminClient();
    const [{ count: certified }, { count: threats }, { count: alerts }] = await Promise.all([
      db.from("organizations").select("*", { count: "exact", head: true }).gte("certification_level", 1),
      db.from("reputation_entries").select("*", { count: "exact", head: true }).eq("status", "blacklisted"),
      db.from("alerts").select("*", { count: "exact", head: true }),
    ]);
    return { certified: certified ?? 0, threats: threats ?? 0, alerts: alerts ?? 0 };
  } catch {
    return null;
  }
}

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const stats = await networkStats();
  return (
    <div className="grid min-h-screen lg:h-screen lg:grid-cols-[1fr_1.1fr] lg:overflow-hidden">
      <div className="flex flex-col justify-center overflow-y-auto px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <Logo className="mb-10" />
          {children}
          <MadeInFrance className="mt-8 flex justify-center lg:hidden" />
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-brand-700 text-white lg:flex lg:flex-col lg:justify-center lg:gap-8 lg:px-14 lg:py-10 [@media(max-height:820px)]:lg:gap-5 [@media(max-height:820px)]:lg:py-6">
        {/* Les deux cercles du logo, en grand : deux entreprises qui se confirment l'une l'autre */}
        <div aria-hidden className="pointer-events-none absolute -right-40 top-1/2 h-[520px] w-[820px] -translate-y-1/2">
          <span className="absolute left-0 top-0 h-[520px] w-[520px] rounded-full bg-white/[0.06]" />
          <span className="absolute left-[300px] top-0 h-[520px] w-[520px] rounded-full bg-teal-300/[0.10]" />
        </div>

        <div className="relative max-w-lg">
          <h2 className="text-[30px] font-semibold leading-[1.15] tracking-tight [@media(max-height:820px)]:text-[26px]">
            Sachez à qui vous parlez
            <br />
            et qui vous payez.
          </h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-brand-100 [@media(max-height:820px)]:hidden">
            Chaque entreprise y a une identité vérifiée. Sentinelle reconnaît vos vrais partenaires et vous prévient avant qu&apos;un faux RIB ou un faux dirigeant ne vous coûte cher.
          </p>
        </div>

        {/* Aperçu du produit */}
        <div className="relative max-w-md space-y-3">
          <div className="rounded-2xl bg-white p-4 text-slate-800 shadow-2xl shadow-indigo-950/30">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-800">TR</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">Transports Rapides du Rhône</p>
                <p className="text-xs text-slate-500">SIREN 812 456 788 · trr-transports.fr</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">
                <BadgeCheck className="h-3 w-3" /> Niveau 4
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] text-slate-600">
              {["Domaine prouvé", "IBAN certifié", "Dirigeant vérifié"].map((t) => (
                <span key={t} className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1.5 text-emerald-800">
                  <ShieldCheck className="h-3 w-3 shrink-0" /> {t}
                </span>
              ))}
            </div>
          </div>
          <div className="ml-8 rounded-2xl bg-white p-4 text-slate-800 shadow-2xl shadow-indigo-950/30">
            <p className="flex items-start gap-2 text-sm font-semibold">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              Nouvel IBAN à l&apos;étranger pour un fournisseur certifié
            </p>
            <p className="mt-1 pl-6 text-xs text-slate-500">L&apos;IBAN reçu par mail ne correspond pas à celui certifié par sa banque.</p>
            <div className="mt-3 flex items-center gap-2 pl-6">
              <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-medium text-white">Demander confirmation</span>
              <span className="text-xs text-slate-500">réponse en un clic</span>
            </div>
          </div>
        </div>

        <div className="relative max-w-lg">
          <ul className="grid grid-cols-3 gap-4 text-sm [@media(max-height:960px)]:hidden">
            {[
              { icon: BadgeCheck, t: "Identités vérifiées", d: "SIREN, domaine, IBAN, dirigeant." },
              { icon: AlertTriangle, t: "Alerte, sans bloquer", d: "Une explication et l'action à faire." },
              { icon: Network, t: "Confirmé par le vrai partenaire", d: "Chaque membre protège les autres." },
            ].map(({ icon: Icon, t, d }) => (
              <li key={t}>
                <span className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20"><Icon className="h-4 w-4" /></span>
                <p className="font-medium leading-snug">{t}</p>
                <p className="mt-0.5 text-xs leading-snug text-brand-100">{d}</p>
              </li>
            ))}
          </ul>

          {stats && (
            <dl className="mt-6 flex gap-8 border-t border-white/15 pt-5 [@media(max-height:960px)]:mt-0">
              {[
                { v: stats.certified, l: "entreprises certifiées" },
                { v: stats.threats, l: "fraudes confirmées en base" },
                { v: stats.alerts, l: "situations analysées" },
              ].map((s) => (
                <div key={s.l}>
                  <dt className="sr-only">{s.l}</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{s.v.toLocaleString("fr-FR")}</dd>
                  <dd className="text-xs text-brand-100">{s.l}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-4 flex items-center gap-2 text-xs text-brand-100">
            <Lock className="h-3.5 w-3.5" /> Données cloisonnées par entreprise · jamais de liste noire publique · conçu pour le RGPD
          </p>
          <MadeInFrance inverted className="mt-3" />
        </div>
      </aside>
    </div>
  );
}
